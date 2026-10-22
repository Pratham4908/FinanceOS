package scripts;

import java.io.*;
import java.util.zip.*;

public class CheckSplitsXml {
    public static void main(String[] args) throws Exception {
        try (ZipFile zip = new ZipFile("eas-artifacts/production-apks/universal.apk")) {
            ZipEntry e = zip.getEntry("res/xml/splits0.xml");
            System.out.println("res/xml/splits0.xml exists: " + (e != null));
            if (e != null) {
                byte[] b = zip.getInputStream(e).readAllBytes();
                System.out.println("splits0.xml size: " + b.length);
            }
            // check any res/xml
            var entries = zip.entries();
            while (entries.hasMoreElements()) {
                ZipEntry entry = entries.nextElement();
                if (entry.getName().startsWith("res/xml")) {
                    System.out.println("Found: " + entry.getName());
                }
            }
        }
    }
}
