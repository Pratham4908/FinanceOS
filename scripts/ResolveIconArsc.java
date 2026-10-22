package scripts;

import java.io.*;
import java.util.zip.*;

public class ResolveIconArsc {
    public static void main(String[] args) throws Exception {
        resolve("eas-artifacts/app-release-base.apk", 0x7f0e0000);
        resolve("eas-artifacts/app-release-base.apk", 0x7f0e0001);
        resolve("eas-artifacts/production-apks/universal.apk", 0x7f0e0000);
        resolve("eas-artifacts/production-apks/universal.apk", 0x7f0e0001);
    }

    static void resolve(String apkPath, int resId) throws Exception {
        System.out.println("Resolving 0x" + Integer.toHexString(resId) + " in " + apkPath);
        try (ZipFile zip = new ZipFile(apkPath)) {
            ZipEntry entry = zip.getEntry("resources.arsc");
            byte[] b = zip.getInputStream(entry).readAllBytes();

            int targetPackage = (resId >> 24) & 0xFF;
            int targetType = (resId >> 16) & 0xFF;
            int targetEntry = resId & 0xFFFF;

            // Simple search for string entries that match ic_launcher or res/
            // Or look in string pool
            // Let's dump all strings in ARSC global string pool
            int chunkType = readShort(b, 0);
            int headerSize = readShort(b, 2);
            int pos = headerSize;
            int poolType = readShort(b, pos);
            if (poolType == 0x0001) {
                int stringCount = readInt(b, pos + 8);
                int flags = readInt(b, pos + 16);
                int stringsStart = readInt(b, pos + 20) + pos;
                boolean isUtf8 = (flags & (1 << 8)) != 0;
                System.out.println("  Global String pool has " + stringCount + " strings");
                int printed = 0;
                for (int i = 0; i < stringCount; i++) {
                    int offset = readInt(b, pos + 28 + i * 4) + stringsStart;
                    String str;
                    if (isUtf8) {
                        int charLen = b[offset] & 0xFF;
                        int byteLenOffset = offset + 1;
                        if ((charLen & 0x80) != 0) byteLenOffset++;
                        int byteLen = b[byteLenOffset] & 0xFF;
                        int dataOffset = byteLenOffset + 1;
                        if ((byteLen & 0x80) != 0) dataOffset++;
                        str = new String(b, dataOffset, byteLen, java.nio.charset.StandardCharsets.UTF_8);
                    } else {
                        int len = readShort(b, offset);
                        str = new String(b, offset + 2, len * 2, java.nio.charset.StandardCharsets.UTF_16LE);
                    }
                    if (str.startsWith("res/") && (str.endsWith(".webp") || str.endsWith(".png") || str.endsWith(".xml"))) {
                        if (printed < 10) {
                            System.out.println("    str[" + i + "]: " + str);
                            printed++;
                        }
                    }
                }
            }
        }
    }

    static int readShort(byte[] b, int offset) {
        return (b[offset] & 0xFF) | ((b[offset + 1] & 0xFF) << 8);
    }

    static int readInt(byte[] b, int offset) {
        return (b[offset] & 0xFF) | ((b[offset + 1] & 0xFF) << 8) | ((b[offset + 2] & 0xFF) << 16) | ((b[offset + 3] & 0xFF) << 24);
    }
}
