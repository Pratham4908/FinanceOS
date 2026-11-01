package scripts;

import java.io.*;
import java.nio.file.*;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import com.android.tools.build.apkzlib.zip.*;

public class PackageAndSignApk {
    public static void main(String[] args) throws Exception {
        System.out.println(">>> Starting Universal Production APK Packaging Pipeline");

        File baseApk = new File("eas-artifacts/production-apks/finance-os-production-v4-universal.apk");
        if (!baseApk.exists()) {
            baseApk = new File("eas-artifacts/production-apks/universal.apk");
        }
        System.out.println("Using base APK: " + baseApk.getAbsolutePath() + " (" + baseApk.length() + " bytes)");

        File alignedApk = new File("build-temp-aligned.apk");
        File finalApk = new File("FinanceOS-release.apk");

        if (alignedApk.exists()) alignedApk.delete();
        if (finalApk.exists()) finalApk.delete();

        // 1. Copy base APK to alignedApk
        Files.copy(baseApk.toPath(), alignedApk.toPath(), StandardCopyOption.REPLACE_EXISTING);
        alignedApk.setWritable(true);

        // 2. Prepare modified clean AndroidManifest.xml:
        //    - Remove bundletool split metadata (0x4bbc to 0x4c84, 200 bytes)
        //    - Bump versionCode to 1000 so it upgrades over any older APK
        byte[] originalManifest;
        try (ZipFile zip = new ZipFile(baseApk)) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            originalManifest = zip.getInputStream(e).readAllBytes();
        }
        byte[] cleanManifest = createCleanManifest(originalManifest);
        System.out.println("Clean manifest prepared: original " + originalManifest.length + " bytes -> clean " + cleanManifest.length + " bytes (versionCode=1000, non-split)");

        // 3. Find latest bundle (prefer .hbc bytecode v96 for native Hermes execution)
        File jsDir = new File("dist/_expo/static/js/android");
        File[] bundleFiles = jsDir.listFiles((d, name) -> name.endsWith(".hbc") || name.endsWith(".js"));
        if (bundleFiles == null || bundleFiles.length == 0) {
            throw new FileNotFoundException("No bundle found in " + jsDir.getAbsolutePath());
        }
        File bundleFile = null;
        for (File f : bundleFiles) {
            if (f.getName().endsWith(".hbc")) {
                bundleFile = f;
                break;
            }
        }
        if (bundleFile == null) bundleFile = bundleFiles[0];
        System.out.println("Using bundle: " + bundleFile.getName() + " (" + bundleFile.length() + " bytes)");

        // 4. Open with ZFile, replace manifest, bundle, add assets, realign
        ZFileOptions options = new ZFileOptions();
        options.setAlignmentRule(AlignmentRules.compose(
            AlignmentRules.constantForSuffix(".so", 16384),
            AlignmentRules.constant(4)
        ));

        try (ZFile zfile = ZFile.openReadWrite(alignedApk, options)) {
            // Remove ONLY cryptographic signature files
            for (StoredEntry entry : new ArrayList<>(zfile.entries())) {
                String name = entry.getCentralDirectoryHeader().getName();
                if (name.startsWith("META-INF/") && (
                    name.endsWith(".SF") ||
                    name.endsWith(".RSA") ||
                    name.endsWith(".DSA") ||
                    name.endsWith(".EC") ||
                    name.equalsIgnoreCase("META-INF/MANIFEST.MF")
                )) {
                    entry.delete();
                }
            }

            // Replace AndroidManifest.xml
            zfile.add("AndroidManifest.xml", new ByteArrayInputStream(cleanManifest));

            // Replace bundle
            try (InputStream is = new BufferedInputStream(new FileInputStream(bundleFile))) {
                zfile.add("assets/index.android.bundle", is);
            }

            // Add/update assets
            File assetsDir = new File("dist/assets");
            File[] assets = assetsDir.listFiles();
            if (assets != null) {
                for (File a : assets) {
                    try (InputStream is = new BufferedInputStream(new FileInputStream(a))) {
                        zfile.add("assets/" + a.getName(), is);
                    }
                }
            }

            // Update native splash screen logos and launcher icons in APK
            String[] densities = {"mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"};
            for (String d : densities) {
                File splashFile = new File("android/app/src/main/res/drawable-" + d + "/splashscreen_logo.png");
                if (splashFile.exists()) {
                    try (InputStream is = new BufferedInputStream(new FileInputStream(splashFile))) {
                        zfile.add("res/drawable-" + d + "-v4/splashscreen_logo.png", is);
                    }
                }
                File iconSquare = new File("android/app/src/main/res/mipmap-" + d + "/ic_launcher.png");
                if (iconSquare.exists()) {
                    try (InputStream is = new BufferedInputStream(new FileInputStream(iconSquare))) {
                        zfile.add("res/mipmap-" + d + "-v4/ic_launcher.webp", is);
                    }
                }
                File iconRound = new File("android/app/src/main/res/mipmap-" + d + "/ic_launcher_round.png");
                if (iconRound.exists()) {
                    try (InputStream is = new BufferedInputStream(new FileInputStream(iconRound))) {
                        zfile.add("res/mipmap-" + d + "-v4/ic_launcher_round.webp", is);
                    }
                }
            }

            // Inject vector icon fonts into assets/fonts/ and fonts/ with all native aliases for React Native & Expo Font
            File fontsDir = new File("node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts");
            File[] fontFiles = fontsDir.listFiles((d, name) -> name.endsWith(".ttf"));
            if (fontFiles != null) {
                System.out.println("Embedding " + fontFiles.length + " vector icon fonts into APK with native aliases...");
                for (File f : fontFiles) {
                    byte[] fontBytes = Files.readAllBytes(f.toPath());
                    String name = f.getName();
                    Set<String> aliases = new LinkedHashSet<>();
                    aliases.add(name);
                    aliases.add(name.toLowerCase());

                    if (name.equalsIgnoreCase("Ionicons.ttf")) {
                        aliases.add("ionicons.ttf");
                        aliases.add("Ionicons.ttf");
                    } else if (name.equalsIgnoreCase("MaterialIcons.ttf")) {
                        aliases.add("material.ttf");
                        aliases.add("MaterialIcons.ttf");
                        aliases.add("materialicons.ttf");
                        aliases.add("Material Icons.ttf");
                    } else if (name.equalsIgnoreCase("MaterialCommunityIcons.ttf")) {
                        aliases.add("material-community.ttf");
                        aliases.add("MaterialCommunityIcons.ttf");
                        aliases.add("materialcommunityicons.ttf");
                        aliases.add("Material Design Icons.ttf");
                    } else if (name.equalsIgnoreCase("Feather.ttf")) {
                        aliases.add("feather.ttf");
                        aliases.add("Feather.ttf");
                    } else if (name.equalsIgnoreCase("FontAwesome.ttf")) {
                        aliases.add("FontAwesome.ttf");
                        aliases.add("fontawesome.ttf");
                    } else if (name.equalsIgnoreCase("AntDesign.ttf")) {
                        aliases.add("anticon.ttf");
                        aliases.add("AntDesign.ttf");
                        aliases.add("antdesign.ttf");
                    } else if (name.equalsIgnoreCase("Entypo.ttf")) {
                        aliases.add("entypo.ttf");
                        aliases.add("Entypo.ttf");
                    } else if (name.equalsIgnoreCase("EvilIcons.ttf")) {
                        aliases.add("evilicons.ttf");
                        aliases.add("EvilIcons.ttf");
                    } else if (name.equalsIgnoreCase("Foundation.ttf")) {
                        aliases.add("foundation.ttf");
                        aliases.add("Foundation.ttf");
                        aliases.add("fontcustom.ttf");
                    } else if (name.equalsIgnoreCase("Octicons.ttf")) {
                        aliases.add("octicons.ttf");
                        aliases.add("Octicons.ttf");
                    } else if (name.equalsIgnoreCase("SimpleLineIcons.ttf")) {
                        aliases.add("simple-line-icons.ttf");
                        aliases.add("SimpleLineIcons.ttf");
                        aliases.add("simplelineicons.ttf");
                    } else if (name.equalsIgnoreCase("Zocial.ttf")) {
                        aliases.add("zocial.ttf");
                        aliases.add("Zocial.ttf");
                    } else if (name.equalsIgnoreCase("Fontisto.ttf")) {
                        aliases.add("Fontisto.ttf");
                        aliases.add("fontisto.ttf");
                    }

                    for (String alias : aliases) {
                        zfile.add("assets/fonts/" + alias, new ByteArrayInputStream(fontBytes));
                        zfile.add("fonts/" + alias, new ByteArrayInputStream(fontBytes));
                    }
                }
            }

            // Realign all entries (4-byte alignment, 16KB for .so)
            zfile.realign();
        }

        System.out.println("ZFile updated and realigned (" + alignedApk.length() + " bytes). Signing with Production Keystore...");

        // 5. Sign with Official Production Keystore
        String ksPath = "credentials/android/keystore.jks";
        char[] pass = "99b2eda3453a734fda079a2c67a5b576".toCharArray();
        KeyStore ks = KeyStore.getInstance("JKS");
        try (FileInputStream fis = new FileInputStream(ksPath)) {
            ks.load(fis, pass);
        }
        String alias = "81d780fd5d5d22d0dbe131458fd4a80e";
        char[] keyPass = "f69c466e98cb5c447c593b93ecdc2991".toCharArray();
        PrivateKey key = (PrivateKey) ks.getKey(alias, keyPass);
        Certificate[] chain = ks.getCertificateChain(alias);
        List<X509Certificate> certs = new ArrayList<>();
        for (Certificate c : chain) certs.add((X509Certificate) c);

        ApkSigner.SignerConfig signerConfig = new ApkSigner.SignerConfig.Builder(
            alias, key, certs
        ).build();

        ApkSigner signer = new ApkSigner.Builder(Collections.singletonList(signerConfig))
            .setInputApk(alignedApk)
            .setOutputApk(finalApk)
            .setMinSdkVersion(21)
            .setV1SigningEnabled(true)
            .setV2SigningEnabled(true)
            .setV3SigningEnabled(true)
            .setAlignFileSize(true)
            .build();

        signer.sign();
        System.out.println("Signed APK created: " + finalApk.getAbsolutePath() + " (" + finalApk.length() + " bytes)");

        // 6. Verify with ApkVerifier
        ApkVerifier verifier = new ApkVerifier.Builder(finalApk)
            .setMinCheckedPlatformVersion(21)
            .setMaxCheckedPlatformVersion(35)
            .build();
        ApkVerifier.Result result = verifier.verify();

        System.out.println("APK Verification Result:");
        System.out.println("  Verified: " + result.isVerified());
        System.out.println("  Scheme v1: " + result.isVerifiedUsingV1Scheme() + " (signers: " + result.getV1SchemeSigners().size() + ")");
        System.out.println("  Scheme v2: " + result.isVerifiedUsingV2Scheme() + " (signers: " + result.getV2SchemeSigners().size() + ")");
        System.out.println("  Scheme v3: " + result.isVerifiedUsingV3Scheme() + " (signers: " + result.getV3SchemeSigners().size() + ")");
        for (var warn : result.getWarnings()) {
            System.out.println("  Warning: " + warn);
        }
        if (!result.isVerified()) {
            for (var err : result.getErrors()) System.err.println("  Error: " + err);
            throw new IllegalStateException("Verification failed!");
        }

        alignedApk.delete();

        // 7. Distribute to all target locations
        List<File> copyTargets = Arrays.asList(
            new File("../FinanceOS-release.apk"),
            new File("../app-release.apk"),
            new File("C:/Users/VICTUS/Downloads/FinanceOS-release.apk"),
            new File("C:/Users/VICTUS/Downloads/app-release.apk"),
            new File("C:/Users/VICTUS/.gemini/antigravity/brain/9894d398-a380-4dac-ab21-f50f5967f768/FinanceOS-release.apk"),
            new File("C:/Users/VICTUS/.gemini/antigravity-ide/brain/c7bb6029-085e-46a1-bab5-5f95c22b36fa/FinanceOS-release.apk"),
            new File("C:/Users/VICTUS/CrossDevice/NARZO 70x 5G (1)/storage/Download/FinanceOS-release.apk"),
            new File("C:/Users/VICTUS/CrossDevice/NARZO 70x 5G (1)/storage/Download/app-release.apk"),
            new File("C:/Users/VICTUS/CrossDevice/NARZO 70x 5G (1)/storage/Aadhar/app-release.apk")
        );

        for (File target : copyTargets) {
            try {
                if (target.getParentFile() != null && target.getParentFile().exists()) {
                    Files.copy(finalApk.toPath(), target.toPath(), StandardCopyOption.REPLACE_EXISTING);
                    System.out.println("Copied successfully to: " + target.getAbsolutePath());
                } else {
                    System.out.println("Parent folder missing, skipped: " + target.getAbsolutePath());
                }
            } catch (Exception ex) {
                System.out.println("Copy skipped for " + target.getAbsolutePath() + ": " + ex.getMessage());
            }
        }

        System.out.println(">>> 100% SUCCESS! Ready for all Android devices.");
    }

    private static byte[] createCleanManifest(byte[] orig) {
        // Cut out split metadata at 0x4bbc to 0x4c84 (200 bytes)
        int cutStart = 0x4bbc;
        int cutEnd = 0x4c84;
        int cutLen = cutEnd - cutStart;

        byte[] mod = new byte[orig.length - cutLen];
        System.arraycopy(orig, 0, mod, 0, cutStart);
        System.arraycopy(orig, cutEnd, mod, cutStart, orig.length - cutEnd);

        // Update total fileSize at offset 4
        int newFileSize = mod.length;
        mod[4] = (byte) (newFileSize & 0xFF);
        mod[5] = (byte) ((newFileSize >> 8) & 0xFF);
        mod[6] = (byte) ((newFileSize >> 16) & 0xFF);
        mod[7] = (byte) ((newFileSize >> 24) & 0xFF);

        // Update versionCode to 1001 at offset 0x2628
        int newVersionCode = 2000;
        mod[0x2628] = (byte) (newVersionCode & 0xFF);
        mod[0x2629] = (byte) ((newVersionCode >> 8) & 0xFF);
        mod[0x262a] = (byte) ((newVersionCode >> 16) & 0xFF);
        mod[0x262b] = (byte) ((newVersionCode >> 24) & 0xFF);

        return mod;
    }
}
