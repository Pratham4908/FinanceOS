package scripts;

import java.io.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.*;
import java.util.zip.*;

public class ParseArscExact {
    public static void main(String[] args) throws Exception {
        parse("eas-artifacts/app-release-base.apk", 0x7f0e0000);
        parse("eas-artifacts/production-apks/universal.apk", 0x7f0e0000);
    }

    static void parse(String apkPath, int resId) throws Exception {
        System.out.println("\nResolving 0x" + Integer.toHexString(resId) + " in " + apkPath);
        try (ZipFile zip = new ZipFile(apkPath)) {
            ZipEntry e = zip.getEntry("resources.arsc");
            byte[] bytes = zip.getInputStream(e).readAllBytes();
            ByteBuffer buf = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);

            int type = buf.getShort() & 0xFFFF;
            int headerSize = buf.getShort() & 0xFFFF;
            int size = buf.getInt();
            int packageCount = buf.getInt();

            System.out.println("Package count: " + packageCount);

            // Read global string pool
            int poolType = buf.getShort() & 0xFFFF;
            int poolHeaderSize = buf.getShort() & 0xFFFF;
            int poolSize = buf.getInt();
            int stringCount = buf.getInt();
            int styleCount = buf.getInt();
            int flags = buf.getInt();
            int stringsStart = buf.getInt();
            int stylesStart = buf.getInt();

            boolean isUtf8 = (flags & (1 << 8)) != 0;
            int poolPos = buf.position() - 28;
            int[] offsets = new int[stringCount];
            for (int i = 0; i < stringCount; i++) {
                offsets[i] = buf.getInt();
            }

            List<String> globalStrings = new ArrayList<>();
            for (int i = 0; i < stringCount; i++) {
                int strOffset = poolPos + stringsStart + offsets[i];
                if (isUtf8) {
                    int charLen = bytes[strOffset] & 0xFF;
                    int byteLenOffset = strOffset + 1;
                    if ((charLen & 0x80) != 0) byteLenOffset++;
                    int byteLen = bytes[byteLenOffset] & 0xFF;
                    int dataOffset = byteLenOffset + 1;
                    if ((byteLen & 0x80) != 0) dataOffset++;
                    globalStrings.add(new String(bytes, dataOffset, byteLen, java.nio.charset.StandardCharsets.UTF_8));
                } else {
                    int len = (bytes[strOffset] & 0xFF) | ((bytes[strOffset + 1] & 0xFF) << 8);
                    globalStrings.add(new String(bytes, strOffset + 2, len * 2, java.nio.charset.StandardCharsets.UTF_16LE));
                }
            }

            // Move to Package chunk
            buf.position(poolPos + poolSize);
            while (buf.hasRemaining()) {
                int chunkStart = buf.position();
                int cType = buf.getShort() & 0xFFFF;
                int cHeaderSize = buf.getShort() & 0xFFFF;
                int cSize = buf.getInt();
                if (cSize <= 0) break;

                if (cType == 0x0200) { // RES_TABLE_PACKAGE_TYPE
                    int pkgId = buf.getInt();
                    byte[] nameBuf = new byte[256];
                    buf.get(nameBuf);
                    String pkgName = new String(nameBuf, "UTF-16LE").trim();
                    System.out.println("Found package: " + pkgName + " id: " + pkgId);

                    int typeStringsOffset = buf.getInt();
                    int lastPublicType = buf.getInt();
                    int keyStringsOffset = buf.getInt();
                    int lastPublicKey = buf.getInt();

                    // Read type strings
                    int subPos = chunkStart + typeStringsOffset;
                    // Read key strings
                    // Let's scan for RES_TABLE_TYPE_TYPE (0x0201)
                    int scanPos = chunkStart + cHeaderSize;
                    buf.position(scanPos);
                    while (buf.position() < chunkStart + cSize) {
                        int blockStart = buf.position();
                        int bType = buf.getShort() & 0xFFFF;
                        int bHeaderSize = buf.getShort() & 0xFFFF;
                        int bSize = buf.getInt();
                        if (bSize <= 0) break;

                        if (bType == 0x0201) { // RES_TABLE_TYPE_TYPE
                            int tId = buf.get() & 0xFF;
                            buf.get(); // res0
                            buf.getShort(); // res1
                            int entryCount = buf.getInt();
                            int entriesStart = buf.getInt();
                            // config
                            if (tId == ((resId >> 16) & 0xFF)) {
                                int entryIdx = resId & 0xFFFF;
                                if (entryIdx < entryCount) {
                                    int entryOffset = buf.getInt(blockStart + bHeaderSize + entryIdx * 4);
                                    if (entryOffset != -1) {
                                        int ePos = blockStart + entriesStart + entryOffset;
                                        int eSize = buf.getShort(ePos) & 0xFFFF;
                                        int eFlags = buf.getShort(ePos + 2) & 0xFFFF;
                                        int keyIdx = buf.getInt(ePos + 4);
                                        // value
                                        int valSize = buf.getShort(ePos + 8) & 0xFFFF;
                                        int valRes0 = buf.get(ePos + 10) & 0xFF;
                                        int valDataType = buf.get(ePos + 11) & 0xFF;
                                        int valData = buf.getInt(ePos + 12);
                                        System.out.println("  Type " + tId + " entry " + entryIdx + ": valDataType=" + valDataType + ", valData=" + valData);
                                        if (valDataType == 3) { // string
                                            System.out.println("  -> points to string: " + globalStrings.get(valData));
                                            // Check if file exists in APK
                                            String filePath = globalStrings.get(valData);
                                            ZipEntry targetEntry = zip.getEntry(filePath);
                                            System.out.println("  -> File in APK exists: " + (targetEntry != null) + " (path: " + filePath + ")");
                                        }
                                    }
                                }
                            }
                        }
                        buf.position(blockStart + bSize);
                    }
                    break;
                }
                buf.position(chunkStart + cSize);
            }
        }
    }
}
