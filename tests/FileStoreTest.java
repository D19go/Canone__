import br.diogo.canonevivo.FileStore;
import java.io.File;
import java.nio.file.Files;

public class FileStoreTest {
    static void check(boolean ok, String what) {
        if (!ok) throw new AssertionError(what);
    }

    public static void main(String[] args) throws Exception {
        File dir = Files.createTempDirectory("canone").toFile();
        FileStore s = new FileStore(new File(dir, "dados"));
        check(s.read("library.json") == null, "ausente");
        check(s.write("library.json", "ação 1") && s.write("library.json", "ação 2"), "gravar e substituir");
        check(s.read("library.json").equals("ação 2"), "utf-8");
        check(s.write("story-s1.json", "{}") && s.list().size() == 2, "lista");
        s.remove("story-s1.json");
        check(s.list().size() == 1, "remover");
        for (String bad : new String[] {"../x", "story-../a.json", "outro.txt", null}) {
            try {
                s.write(bad, "x");
                throw new AssertionError("aceitou " + bad);
            } catch (IllegalArgumentException expected) {
            }
        }
        System.out.println("arquivos (java) ok");
    }
}
