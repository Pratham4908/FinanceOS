package scripts;

import java.io.*;
import java.util.zip.*;

public class CheckHbcVersion {
    public static void main(String[] args) throws Exception {
        checkInApk("eas-artifacts/production-apks/universal.apk");
        checkInApk("FinanceOS-release.apk");

        File jsDir = new File("dist/_expo/static/js/android");
        for (File f : jsDir.listFiles((d, n) -> n.endsWith(".hbc"))) {
            checkFile(f);
        }
    }

    static void checkInApk(String apk) throws Exception {
        System.out.println("Checking bundle in " + apk);
        try (ZipFile zip = new ZipFile(apk)) {
            ZipEntry e = zip.getEntry("assets/index.android.bundle");
            if (e == null) {
                System.out.println("  No assets/index.android.bundle!");
                return;
            }
            byte[] header = zip.getInputStream(e).readNBytes(16);
            printHbcHeader(header);
        }
    }

    static void checkFile(File f) throws Exception {
        System.out.println("Checking file " + f.getName());
        try (FileInputStream fis = new FileInputStream(f)) {
            byte[] header = fis.readNBytes(16);
            printHbcHeader(header);
        }
    }

    static void printHbcHeader(byte[] h) {
        long magic = 0;
        for (int i = 0; i < 8; i++) {
            magic |= ((long)(h[i] & 0xFF)) << (i * 8);
        }
        int version = (h[8] & 0xFF) | ((h[9] & 0xFF) << 8) | ((h[10] & 0xFF) << 16) | ((h[11] & 0xFF) << 24);
        System.out.printf("  Magic: 0x%016x, Bytecode Version: %d\n", magic, version);
    }
}
