package scripts;

import java.io.*;
import java.util.zip.*;

public class VerifySplitsOffset {
    public static void main(String[] args) throws Exception {
        try (ZipFile zip = new ZipFile("eas-artifacts/production-apks/universal.apk")) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            byte[] b = zip.getInputStream(e).readAllBytes();
            System.out.println("Manifest length: " + b.length);
            // Let's inspect from 0x4bb0 to end
            for (int i = 0x4bbc; i < b.length; i++) {
                // print hex
            }
            int type1 = (b[0x4bbc] & 0xFF) | ((b[0x4bbd] & 0xFF) << 8);
            int size1 = (b[0x4bc0] & 0xFF) | ((b[0x4bc1] & 0xFF) << 8);
            System.out.printf("Chunk at 0x4bbc: type=0x%04x size=%d\n", type1, size1);
            int type2 = (b[0x4c20] & 0xFF) | ((b[0x4c21] & 0xFF) << 8);
            int size2 = (b[0x4c24] & 0xFF) | ((b[0x4c25] & 0xFF) << 8);
            System.out.printf("Chunk at 0x4c20: type=0x%04x size=%d\n", type2, size2);
        }
    }
}
