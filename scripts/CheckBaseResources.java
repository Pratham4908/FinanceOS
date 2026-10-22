package scripts;

import java.io.*;
import java.util.*;
import java.util.zip.*;

public class CheckBaseResources {
    public static void main(String[] args) throws Exception {
        try (ZipFile zip = new ZipFile("eas-artifacts/app-release-base.apk")) {
            System.out.println("Total entries in app-release-base.apk: " + zip.size());
            Enumeration<? extends ZipEntry> entries = zip.entries();
            int resCount = 0;
            List<String> resNames = new ArrayList<>();
            while (entries.hasMoreElements()) {
                ZipEntry e = entries.nextElement();
                String name = e.getName();
                if (name.startsWith("res/")) {
                    resCount++;
                    if (resNames.size() < 30) {
                        resNames.add(name);
                    }
                }
            }
            System.out.println("res/ entries count: " + resCount);
            for (String r : resNames) {
                System.out.println("  " + r);
            }
        }
    }
}
