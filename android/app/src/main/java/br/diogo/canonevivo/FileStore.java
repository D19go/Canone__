package br.diogo.canonevivo;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/** Arquivos de texto dentro de uma pasta, gravados por troca atômica. */
public class FileStore {
    private static final Pattern NAME =
            Pattern.compile("library\\.json|story-[A-Za-z0-9_-]+\\.json|img-[A-Za-z0-9_-]+\\.img");
    private final File dir;

    public FileStore(File dir) {
        this.dir = dir;
        dir.mkdirs();
    }

    private File file(String name) {
        if (name == null || !NAME.matcher(name).matches()) throw new IllegalArgumentException("nome inválido");
        return new File(dir, name);
    }

    public List<String> list() {
        List<String> out = new ArrayList<>();
        String[] all = dir.list();
        if (all == null) throw new IllegalStateException("pasta ilegível");
        for (String n : all) if (NAME.matcher(n).matches()) out.add(n);
        return out;
    }

    public String read(String name) throws IOException {
        File f = file(name);
        return f.exists() ? new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8) : null;
    }

    public synchronized boolean write(String name, String text) {
        File target = file(name);
        File temp = new File(dir, name + ".tmp");
        try {
            try (FileOutputStream out = new FileOutputStream(temp)) {
                out.write(text.getBytes(StandardCharsets.UTF_8));
                out.getFD().sync();
            }
            Files.move(temp.toPath(), target.toPath(), StandardCopyOption.ATOMIC_MOVE);
            return true;
        } catch (IOException e) {
            temp.delete();
            return false;
        }
    }

    public void remove(String name) {
        file(name).delete();
    }
}
