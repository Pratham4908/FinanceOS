package scripts;

import java.io.*;
import java.util.*;
import java.util.zip.*;

public class InspectAllBases {
    public static void main(String[] args) throws Exception {
        String[] apks = {
            "eas-artifacts/app-release-base.apk",
            "eas-artifacts/finance-os-eas-preview.apk",
            "eas-artifacts/production-apks/finance-os-production-v4-universal.apk",
            "eas-artifacts/production-apks/universal.apk",
            "eas-artifacts/production-apks/finance-os-production-v4-universal-signed.apk"
        };

        for (String path : apks) {
            File f = new File(path);
            if (!f.exists()) {
                System.out.println("NOT FOUND: " + path);
                continue;
            }
            System.out.println("\n========================================");
            System.out.println("INSPECTING: " + path + " (" + f.length() + " bytes)");
            try (ZipFile zip = new ZipFile(f)) {
                Enumeration<? extends ZipEntry> entries = zip.entries();
                int mipmaps = 0;
                int soCount = 0;
                boolean hasSplits = false;
                boolean hasManifest = false;
                List<String> mipmapList = new ArrayList<>();
                Set<String> abis = new HashSet<>();

                while (entries.hasMoreElements()) {
                    ZipEntry entry = entries.nextElement();
                    String name = entry.getName();
                    if (name.equals("AndroidManifest.xml")) {
                        hasManifest = true;
                        byte[] bytes = zip.getInputStream(entry).readAllBytes();
                        String s = new String(bytes, 0, bytes.length, java.nio.charset.StandardCharsets.ISO_8859_1);
                        if (s.contains("splits") || s.contains("com.android.vending.splits")) {
                            hasSplits = true;
                        }
                    }
                    if (name.contains("mipmap") || name.contains("ic_launcher")) {
                        mipmaps++;
                        if (mipmapList.size() < 10) mipmapList.add(name);
                    }
                    if (name.startsWith("lib/") && name.endsWith(".so")) {
                        soCount++;
                        String[] parts = name.split("/");
                        if (parts.length > 1) abis.add(parts[1]);
                    }
                }
                System.out.println("  AndroidManifest.xml: " + hasManifest + ", hasSplits: " + hasSplits);
                System.out.println("  Mipmaps count: " + mipmaps + " -> " + mipmapList);
                System.out.println("  Native .so count: " + soCount + ", ABIs: " + abis);
            } catch (Exception e) {
                System.out.println("  ERROR: " + e.getMessage());
            }
        }
    }
}
