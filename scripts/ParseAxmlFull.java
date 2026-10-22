package scripts;

import java.io.*;
import java.util.*;
import java.util.zip.*;

public class ParseAxmlFull {
    public static void main(String[] args) throws Exception {
        parseApkManifest("eas-artifacts/app-release-base.apk");
        parseApkManifest("eas-artifacts/production-apks/universal.apk");
    }

    static void parseApkManifest(String path) throws Exception {
        System.out.println("=================================================");
        System.out.println("PARSING AXML: " + path);
        try (ZipFile zip = new ZipFile(path)) {
            ZipEntry e = zip.getEntry("AndroidManifest.xml");
            byte[] b = zip.getInputStream(e).readAllBytes();
            parseAxml(b);
        }
    }

    static void parseAxml(byte[] b) {
        int pos = 0;
        int headerType = readShort(b, 0);
        int headerSize = readShort(b, 2);
        int fileSize = readInt(b, 4);
        pos = headerSize;

        List<String> stringPool = new ArrayList<>();

        while (pos < b.length) {
            int chunkType = readShort(b, pos);
            int chunkHeaderSize = readShort(b, pos + 2);
            int chunkSize = readInt(b, pos + 4);
            if (chunkSize <= 0) break;

            if (chunkType == 0x0001) { // RES_XML_STRING_POOL_TYPE
                int stringCount = readInt(b, pos + 8);
                int flags = readInt(b, pos + 16);
                int stringsStart = readInt(b, pos + 20) + pos;
                boolean isUtf8 = (flags & (1 << 8)) != 0;
                for (int i = 0; i < stringCount; i++) {
                    int offset = readInt(b, pos + 28 + i * 4) + stringsStart;
                    String str;
                    if (isUtf8) {
                        int charLen = b[offset] & 0xFF;
                        int byteLenOffset = offset + 1;
                        if ((charLen & 0x80) != 0) byteLenOffset++;
                        int byteLen = b[byteLenOffset] & 0xFF;
                        int dataOffset = byteLenOffset + 1;
                        if ((byteLen & 0x80) != 0) dataOffset++;
                        str = new String(b, dataOffset, byteLen, java.nio.charset.StandardCharsets.UTF_8);
                    } else {
                        int len = readShort(b, offset);
                        str = new String(b, offset + 2, len * 2, java.nio.charset.StandardCharsets.UTF_16LE);
                    }
                    stringPool.add(str);
                }
            } else if (chunkType == 0x0102) { // RES_XML_START_ELEMENT_TYPE
                int nameIdx = readInt(b, pos + 20);
                int attrCount = readShort(b, pos + 28);
                String elemName = nameIdx >= 0 && nameIdx < stringPool.size() ? stringPool.get(nameIdx) : ("idx:" + nameIdx);
                System.out.println("<" + elemName);
                int attrPos = pos + 36;
                for (int i = 0; i < attrCount; i++) {
                    int attrNameIdx = readInt(b, attrPos + 4);
                    int rawValIdx = readInt(b, attrPos + 8);
                    int dataType = (b[attrPos + 15] & 0xFF);
                    int dataVal = readInt(b, attrPos + 16);
                    String attrName = attrNameIdx >= 0 && attrNameIdx < stringPool.size() ? stringPool.get(attrNameIdx) : ("idx:" + attrNameIdx);
                    String val = (rawValIdx >= 0 && rawValIdx < stringPool.size()) ? stringPool.get(rawValIdx) : ("type:" + dataType + " val:0x" + Integer.toHexString(dataVal));
                    System.out.println("    " + attrName + " = " + val);
                    attrPos += 20;
                }
            }
            pos += chunkSize;
        }
    }

    static int readShort(byte[] b, int offset) {
        return (b[offset] & 0xFF) | ((b[offset + 1] & 0xFF) << 8);
    }

    static int readInt(byte[] b, int offset) {
        return (b[offset] & 0xFF) | ((b[offset + 1] & 0xFF) << 8) | ((b[offset + 2] & 0xFF) << 16) | ((b[offset + 3] & 0xFF) << 24);
    }
}
