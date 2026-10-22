package scripts;

import java.io.*;
import java.security.*;
import java.security.cert.*;
import java.util.*;
import com.android.apksig.*;

public class CheckAllCerts {
    public static void main(String[] args) throws Exception {
        System.out.println("=== KEYSTORE CERT ===");
        KeyStore ks = KeyStore.getInstance("JKS");
        try (FileInputStream fis = new FileInputStream("credentials/android/keystore.jks")) {
            ks.load(fis, "99b2eda3453a734fda079a2c67a5b576".toCharArray());
        }
        Enumeration<String> aliases = ks.aliases();
        while (aliases.hasMoreElements()) {
            String a = aliases.nextElement();
            X509Certificate cert = (X509Certificate) ks.getCertificate(a);
            System.out.println("Keystore Alias: " + a);
            printCert(cert);
        }

        String[] apks = {
            "eas-artifacts/finance-os-eas-preview.apk",
            "eas-artifacts/production-apks/finance-os-production-v4-universal-signed.apk",
            "eas-artifacts/app-release-base.apk",
            "FinanceOS-release.apk"
        };

        for (String p : apks) {
            File f = new File(p);
            if (!f.exists()) continue;
            System.out.println("\n=== CERT FOR " + p + " ===");
            try {
                ApkVerifier verifier = new ApkVerifier.Builder(f).build();
                ApkVerifier.Result res = verifier.verify();
                System.out.println("  Verified: " + res.isVerified());
                for (X509Certificate cert : res.getSignerCertificates()) {
                    printCert(cert);
                }
            } catch (Exception e) {
                System.out.println("  Error: " + e.getMessage());
            }
        }
    }

    static void printCert(X509Certificate cert) throws Exception {
        System.out.println("  Subject: " + cert.getSubjectX500Principal());
        System.out.println("  Issuer:  " + cert.getIssuerX500Principal());
        System.out.println("  Serial:  " + cert.getSerialNumber());
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] fp = md.digest(cert.getEncoded());
        StringBuilder sb = new StringBuilder();
        for (byte b : fp) {
            sb.append(String.format("%02X:", b));
        }
        sb.setLength(sb.length() - 1);
        System.out.println("  SHA-256: " + sb.toString());
    }
}
