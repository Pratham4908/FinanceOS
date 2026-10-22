package scripts;

import java.io.*;
import java.util.*;
import java.util.zip.*;

public class CheckAlignment {
    public static void main(String[] args) throws Exception {
        check("FinanceOS-release.apk");
        check("eas-artifacts/production-apks/finance-os-production-v4-universal-signed.apk");
    }

    static void check(String apkPath) throws Exception {
        System.out.println("\nChecking alignment for: " + apkPath);
        File f = new File(apkPath);
        if (!f.exists()) {
            System.out.println("File not found: " + apkPath);
            return;
        }

        try (RandomAccessFile raf = new RandomAccessFile(f, "r")) {
            // Read End of Central Directory
            long length = raf.length();
            // simple check by scanning local file headers
            long pos = 0;
            int total = 0;
            int misaligned4 = 0;
            int misaligned16k = 0;

            while (pos < length - 30) {
                raf.seek(pos);
                int sig = Integer.reverseBytes(raf.readInt());
                if (sig != 0x04034b50) { // Local File Header signature
                    break;
                }
                raf.seek(pos + 8);
                int method = Short.reverseBytes(raf.readShort()) & 0xFFFF;
                raf.seek(pos + 26);
                int nameLen = Short.reverseBytes(raf.readShort()) & 0xFFFF;
                int extraLen = Short.reverseBytes(raf.readShort()) & 0xFFFF;

                byte[] nameBuf = new byte[nameLen];
                raf.readFully(nameBuf);
                String name = new String(nameBuf, "UTF-8");

                long dataOffset = pos + 30 + nameLen + extraLen;
                total++;

                if (method == 0) { // STORED (uncompressed)
                    if (dataOffset % 4 != 0) {
                        misaligned4++;
                        System.out.println("  MISALIGNED 4B (STORED): " + name + " at offset " + dataOffset);
                    }
                    if (name.endsWith(".so")) {
                        if (dataOffset % 16384 != 0) {
                            misaligned16k++;
                            if (misaligned16k <= 5) {
                                System.out.println("  MISALIGNED 16KB (.so): " + name + " at offset " + dataOffset + " (mod 16384 = " + (dataOffset % 16384) + ")");
                            }
                        }
                    }
                }

                // read compressed size
                raf.seek(pos + 18);
                long compSize = Integer.reverseBytes(raf.readInt()) & 0xFFFFFFFFL;
                pos = dataOffset + compSize;
            }
            System.out.println("Total local headers scanned: " + total);
            System.out.println("Misaligned 4B: " + misaligned4);
            System.out.println("Misaligned 16KB (.so): " + misaligned16k);
        }
    }
}
