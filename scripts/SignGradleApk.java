package scripts;

import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;

public final class SignGradleApk {
    private SignGradleApk() {}

    public static void main(String[] args) throws Exception {
        File inputApk = new File("android/app/build/outputs/apk/release/app-release-unsigned.apk");
        String configuredOutput = System.getenv("FINANCEOS_OUTPUT_APK");
        File outputApk = configuredOutput == null || configuredOutput.isBlank()
            ? new File("FinanceOS-release.apk")
            : new File(configuredOutput);
        outputApk = outputApk.getAbsoluteFile();
        File outputDirectory = outputApk.getParentFile();
        if (outputDirectory != null) {
            Files.createDirectories(outputDirectory.toPath());
        }
        File candidateApk = new File(outputDirectory, outputApk.getName() + ".tmp");
        if (!inputApk.isFile()) {
            throw new IllegalStateException(
                "Build the current Android release APK before signing: " + inputApk.getAbsolutePath()
            );
        }

        String keystorePath = requireEnvironmentVariable("FINANCEOS_KEYSTORE_PATH");
        char[] storePassword = requireEnvironmentVariable("FINANCEOS_KEYSTORE_PASSWORD").toCharArray();
        KeyStore keystore = KeyStore.getInstance("JKS");
        try (FileInputStream stream = new FileInputStream(keystorePath)) {
            keystore.load(stream, storePassword);
        } finally {
            Arrays.fill(storePassword, '\0');
        }

        String alias = requireEnvironmentVariable("FINANCEOS_KEY_ALIAS");
        char[] keyPassword = requireEnvironmentVariable("FINANCEOS_KEY_PASSWORD").toCharArray();
        PrivateKey privateKey;
        try {
            privateKey = (PrivateKey) keystore.getKey(alias, keyPassword);
        } finally {
            Arrays.fill(keyPassword, '\0');
        }
        Certificate[] certificateChain = keystore.getCertificateChain(alias);
        if (privateKey == null || certificateChain == null || certificateChain.length == 0) {
            throw new IllegalStateException("The configured Android signing key is incomplete.");
        }

        List<X509Certificate> certificates = new ArrayList<>();
        for (Certificate certificate : certificateChain) {
            certificates.add((X509Certificate) certificate);
        }

        ApkSigner.SignerConfig signerConfig = new ApkSigner.SignerConfig.Builder(
            alias, privateKey, certificates
        ).build();
        ApkSigner signer = new ApkSigner.Builder(Collections.singletonList(signerConfig))
            .setInputApk(inputApk)
            .setOutputApk(candidateApk)
            .setMinSdkVersion(24)
            .setV1SigningEnabled(true)
            .setV2SigningEnabled(true)
            .setV3SigningEnabled(true)
            .setAlignFileSize(true)
            .build();
        signer.sign();

        ApkVerifier.Result result = new ApkVerifier.Builder(candidateApk)
            .setMinCheckedPlatformVersion(24)
            .setMaxCheckedPlatformVersion(35)
            .build()
            .verify();
        if (!result.isVerified()) {
            throw new IllegalStateException("Signed Android release APK failed signature verification.");
        }

        Files.move(candidateApk.toPath(), outputApk.toPath(), StandardCopyOption.REPLACE_EXISTING);

        System.out.println("Signed current Gradle release APK: " + outputApk.getAbsolutePath());
        System.out.println("Signature verified: v1=" + result.isVerifiedUsingV1Scheme()
            + ", v2=" + result.isVerifiedUsingV2Scheme()
            + ", v3=" + result.isVerifiedUsingV3Scheme());
    }

    private static String requireEnvironmentVariable(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Missing required signing environment variable: " + name);
        }
        return value;
    }
}
