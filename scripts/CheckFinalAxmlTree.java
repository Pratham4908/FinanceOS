package scripts;

public class CheckFinalAxmlTree {
    public static void main(String[] args) throws Exception {
        System.out.println("Checking FinanceOS-release.apk tree...");
        ParseAxmlFull.parseApkManifest("FinanceOS-release.apk");
    }
}
