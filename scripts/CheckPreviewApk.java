package scripts;

import java.io.*;
import java.util.zip.*;

public class CheckPreviewApk {
    public static void main(String[] args) throws Exception {
        check("eas-preview", "eas-artifacts/finance-os-eas-preview.apk");
        check("v4-universal", "eas-artifacts/production-apks/finance-os-production-v4-universal-signed.apk");
    }

    private static void check(String label, String path) throws Exception {
        System.out.println("=== " + label + " (" + path + ") ===");
        try (ZipFile zip = new ZipFile(path)) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            byte[] bytes;
            try (InputStream is = zip.getInputStream(e)) {
                bytes = is.readAllBytes();
            }
            String xml = new String(bytes, java.nio.charset.StandardCharsets.ISO_8859_1);
            System.out.println("Contains 'splits': " + xml.contains("splits"));
            System.out.println("Contains 'versionName': " + xml.contains("versionName"));
            System.out.println("Contains 'versionCode': " + xml.contains("versionCode"));
            System.out.println("Contains 'com.personal.financeos': " + xml.contains("com.personal.financeos"));
        }
    }
}
