package scripts;

import java.io.*;
import java.util.*;
import java.util.zip.*;

public class CheckArsc {
    public static void main(String[] args) throws Exception {
        checkArsc("eas-artifacts/app-release-base.apk");
        checkArsc("eas-artifacts/production-apks/universal.apk");
    }

    static void checkArsc(String apk) throws Exception {
        System.out.println("\nChecking ARSC in " + apk);
        try (ZipFile zip = new ZipFile(apk)) {
            ZipEntry e = zip.getEntry("resources.arsc");
            byte[] b = zip.getInputStream(e).readAllBytes();
            System.out.println("resources.arsc size: " + b.length);
            // Search for strings in arsc
            String s = new String(b, java.nio.charset.StandardCharsets.ISO_8859_1);
            System.out.println("Contains ic_launcher: " + s.contains("ic_launcher"));
            System.out.println("Contains mipmap: " + s.contains("mipmap"));
            System.out.println("Contains com.android.vending.splits: " + s.contains("com.android.vending.splits"));
        }
    }
}
