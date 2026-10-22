package scripts;

import java.io.*;
import java.util.*;
import java.util.zip.*;

public class InspectAxmlChunks {
    public static void main(String[] args) throws Exception {
        try (ZipFile zip = new ZipFile("eas-artifacts/production-apks/universal.apk")) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            byte[] b = zip.getInputStream(e).readAllBytes();
            System.out.println("Manifest size: " + b.length);

            int pos = 8; // skip header
            while (pos < b.length) {
                int type = readShort(b, pos);
                int headerSize = readShort(b, pos + 2);
                int size = readInt(b, pos + 4);
                System.out.printf("Offset 0x%x: type 0x%04x size %d\n", pos, type, size);
                pos += size;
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
