package scripts;

import java.io.*;
import java.util.zip.*;

public class TestManifestFix {
    public static void main(String[] args) throws Exception {
        byte[] original;
        try (ZipFile zip = new ZipFile("eas-artifacts/production-apks/universal.apk")) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            original = zip.getInputStream(e).readAllBytes();
        }

        System.out.println("Original manifest length: " + original.length);

        // 1. Cut out bytes from 0x4bbc to 0x4c84 (200 bytes)
        int cutStart = 0x4bbc;
        int cutEnd = 0x4c84;
        int cutLen = cutEnd - cutStart;

        byte[] modified = new byte[original.length - cutLen];
        System.arraycopy(original, 0, modified, 0, cutStart);
        System.arraycopy(original, cutEnd, modified, cutStart, original.length - cutEnd);

        // 2. Update total fileSize at offset 4 (4 bytes little-endian)
        int newFileSize = modified.length;
        modified[4] = (byte) (newFileSize & 0xFF);
        modified[5] = (byte) ((newFileSize >> 8) & 0xFF);
        modified[6] = (byte) ((newFileSize >> 16) & 0xFF);
        modified[7] = (byte) ((newFileSize >> 24) & 0xFF);

        // 3. Update versionCode to 1000 at offset 0x2628 (valData of attr 0)
        int newVersionCode = 1000;
        modified[0x2628] = (byte) (newVersionCode & 0xFF);
        modified[0x2629] = (byte) ((newVersionCode >> 8) & 0xFF);
        modified[0x262a] = (byte) ((newVersionCode >> 16) & 0xFF);
        modified[0x262b] = (byte) ((newVersionCode >> 24) & 0xFF);

        System.out.println("Modified manifest length: " + modified.length);

        // 4. Test parsing the modified manifest
        CheckManifestAttrs.dumpAttrs(modified);

        // 5. Test scanning chunks of modified manifest
        int pos = 8;
        while (pos < modified.length) {
            int type = (modified[pos] & 0xFF) | ((modified[pos + 1] & 0xFF) << 8);
            int size = (modified[pos + 4] & 0xFF) | ((modified[pos + 5] & 0xFF) << 8) | ((modified[pos + 6] & 0xFF) << 16) | ((modified[pos + 7] & 0xFF) << 24);
            if (size <= 0) {
                System.out.println("Error: size <= 0 at pos 0x" + Integer.toHexString(pos));
                break;
            }
            pos += size;
        }
        System.out.println("All chunks scanned cleanly! Final pos = " + pos + " == " + modified.length + " (" + (pos == modified.length) + ")");
    }
}
