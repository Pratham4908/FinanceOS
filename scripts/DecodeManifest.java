package scripts;

import java.io.*;
import java.util.zip.*;

public class DecodeManifest {
    public static void main(String[] args) throws Exception {
        dumpManifest("eas-artifacts/production-apks/finance-os-production-v4-universal.apk");
        dumpManifest("eas-artifacts/app-release-base.apk");
    }

    static void dumpManifest(String apkPath) throws Exception {
        System.out.println("=== MANIFEST FOR: " + apkPath + " ===");
        try (ZipFile zip = new ZipFile(apkPath)) {
            ZipEntry entry = zip.getEntry("AndroidManifest.xml");
            if (entry == null) {
                System.out.println("No AndroidManifest.xml found!");
                return;
            }
            byte[] bytes = zip.getInputStream(entry).readAllBytes();
            // Parse binary xml string pool
            // AXML format: 
            // 0x00080003 is chunk type
            // Chunk header: type (2 bytes), header size (2 bytes), chunk size (4 bytes)
            // String pool starts after header
            int pos = 8;
            int type = readShort(bytes, pos);
            if (type == 0x0001) { // string pool chunk
                int stringCount = readInt(bytes, pos + 8);
                int styleCount = readInt(bytes, pos + 12);
                int flags = readInt(bytes, pos + 16);
                int stringsStart = readInt(bytes, pos + 20) + pos;
                boolean isUtf8 = (flags & (1 << 8)) != 0;
                System.out.println("String count: " + stringCount + ", isUtf8: " + isUtf8);

                for (int i = 0; i < stringCount; i++) {
                    int strOffset = readInt(bytes, pos + 28 + i * 4) + stringsStart;
                    String s;
                    if (isUtf8) {
                        // UTF-8: length is 1 or 2 bytes, then utf-8 length 1 or 2 bytes
                        int charLen = bytes[strOffset] & 0xFF;
                        int byteLenOffset = strOffset + 1;
                        if ((charLen & 0x80) != 0) byteLenOffset++;
                        int byteLen = bytes[byteLenOffset] & 0xFF;
                        int dataOffset = byteLenOffset + 1;
                        if ((byteLen & 0x80) != 0) dataOffset++;
                        s = new String(bytes, dataOffset, byteLen, java.nio.charset.StandardCharsets.UTF_8);
                    } else {
                        int charLen = readShort(bytes, strOffset);
                        s = new String(bytes, strOffset + 2, charLen * 2, java.nio.charset.StandardCharsets.UTF_16LE);
                    }
                    if (s.contains("split") || s.contains("package") || s.contains("version") || s.contains("icon") || s.contains("FinanceOS") || s.contains("personal")) {
                        System.out.println("  str[" + i + "]: " + s);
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
