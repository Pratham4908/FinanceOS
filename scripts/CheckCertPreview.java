package scripts;

import java.io.*;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.HexFormat;
import com.android.apksig.ApkVerifier;

public class CheckCertPreview {
    public static void main(String[] args) throws Exception {
        check("eas-preview", new File("eas-artifacts/finance-os-eas-preview.apk"));
        check("v4-universal-signed", new File("eas-artifacts/production-apks/finance-os-production-v4-universal-signed.apk"));
    }

    private static void check(String label, File f) throws Exception {
        System.out.println("=== " + label + " (" + f.length() + " bytes) ===");
        ApkVerifier v = new ApkVerifier.Builder(f).build();
        ApkVerifier.Result r = v.verify();
        System.out.println("Verified: " + r.isVerified() + " (v1=" + r.isVerifiedUsingV1Scheme() + ", v2=" + r.isVerifiedUsingV2Scheme() + ", v3=" + r.isVerifiedUsingV3Scheme() + ")");
        for (var s : r.getSigners()) {
            X509Certificate cert = s.getCertificate();
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(cert.getEncoded());
            String hex = HexFormat.ofDelimiter(":").formatHex(digest).toUpperCase();
            System.out.println("  Signer: " + cert.getSubjectDN());
            System.out.println("  Serial: " + cert.getSerialNumber());
            System.out.println("  SHA256: " + hex);
        }
    }
}
