package scripts;

import java.io.*;
import java.util.zip.*;

public class CheckCurrentFinalApk {
    public static void main(String[] args) throws Exception {
        dump("FinanceOS-release.apk");
    }

    static void dump(String apk) throws Exception {
        System.out.println("Checking " + apk);
        try (ZipFile zip = new ZipFile(apk)) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            byte[] b = zip.getInputStream(e).readAllBytes();
            CheckManifestAttrs.dumpAttrs(b);
        }
    }
}
