package scripts;

import java.io.*;
import java.util.zip.*;

public class CheckBaseSplits {
    public static void main(String[] args) throws Exception {
        dump("eas-artifacts/app-release-base.apk");
        dump("eas-artifacts/production-apks/universal.apk");
    }

    static void dump(String path) throws Exception {
        System.out.println("Checking " + path);
        try (ZipFile zip = new ZipFile(path)) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            byte[] b = zip.getInputStream(e).readAllBytes();
            boolean found = false;
            for (int i = 0; i < b.length - 20; i++) {
                // look for 'v' 'e' 'n' 'd' 'i' 'n' 'g'
                if ((b[i] == 'v' || b[i+1] == 'v') && 
                    (new String(b, i, Math.min(60, b.length - i), java.nio.charset.StandardCharsets.ISO_8859_1).contains("splits") ||
                     new String(b, i, Math.min(60, b.length - i), java.nio.charset.StandardCharsets.UTF_16LE).contains("splits"))) {
                    found = true;
                    break;
                }
            }
            System.out.println("  Contains 'splits': " + found);
        }
    }
}
