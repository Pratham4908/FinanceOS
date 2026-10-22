package scripts;

import java.io.*;
import java.util.zip.*;

public class LocateVersionCode {
    public static void main(String[] args) throws Exception {
        try (ZipFile zip = new ZipFile("eas-artifacts/production-apks/universal.apk")) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            byte[] b = zip.getInputStream(e).readAllBytes();
            // Start of <manifest> element is at 0x25f4
            int startManifest = 0x25f4;
            int type = readShort(b, startManifest);
            int size = readInt(b, startManifest + 4);
            int attrCount = readShort(b, startManifest + 28);
            System.out.println("Manifest element at 0x" + Integer.toHexString(startManifest) + ", attrCount=" + attrCount);

            int attrPos = startManifest + 36;
            for (int i = 0; i < attrCount; i++) {
                int nsIdx = readInt(b, attrPos);
                int nameIdx = readInt(b, attrPos + 4);
                int rawVal = readInt(b, attrPos + 8);
                int valType = b[attrPos + 15] & 0xFF;
                int valData = readInt(b, attrPos + 16);
                System.out.printf("Attr %d at offset 0x%x: ns=%d, nameIdx=%d, rawVal=%d, valType=%d, valData=0x%x (%d)\n",
                    i, attrPos, nsIdx, nameIdx, rawVal, valType, valData, valData);
                attrPos += 20;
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
