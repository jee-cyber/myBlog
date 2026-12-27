package blog;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.util.DefaultIndenter;
import com.fasterxml.jackson.core.util.DefaultPrettyPrinter;
import com.fasterxml.jackson.core.util.Separators;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import static blog.Main.JSON;

final class BlogStore {
    private static final String ARTICLE = "slug,cover,title,category,keywords,summary,chapters,date,markdown";
    private static final String PROJECT = "id,cover,name,stack,intro,detail,article";
    private static final String PROFILE = "name,title,blog,description,github,source,site,experience,region";
    private final Path root;
    private final Path snapshot;
    private final String jdbc;

    BlogStore(Path root) throws Exception {
        this.root = root;
        snapshot = root.resolve("src/content/blog.json");
        Path dir = Files.createDirectories(root.resolve(".blog-private"));
        jdbc = "jdbc:sqlite:" + dir.resolve("blog.sqlite").toAbsolutePath();
        boolean fresh;
        try (Connection db = DriverManager.getConnection(jdbc); var sql = db.createStatement()) {
            sql.execute("CREATE TABLE IF NOT EXISTS categories (position INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE)");
            sql.execute("""
                    CREATE TABLE IF NOT EXISTS articles (
                      position INTEGER NOT NULL, draft INTEGER NOT NULL CHECK (draft IN (0,1)),
                      slug TEXT PRIMARY KEY, cover TEXT NOT NULL, title TEXT NOT NULL,
                      category TEXT NOT NULL REFERENCES categories(name), keywords TEXT NOT NULL,
                      summary TEXT NOT NULL, chapters TEXT NOT NULL CHECK (json_valid(chapters)),
                      date TEXT NOT NULL, markdown TEXT, UNIQUE(draft, position))
                    """);
            // NULL means the original chapter editor. An empty Markdown draft is distinct.
            boolean hasMarkdown;
            try (var column = sql.executeQuery("SELECT 1 FROM pragma_table_info('articles') WHERE name = 'markdown'")) {
                hasMarkdown = column.next();
            }
            if (!hasMarkdown) sql.execute("ALTER TABLE articles ADD COLUMN markdown TEXT");
            sql.execute("""
                    CREATE TABLE IF NOT EXISTS projects (
                      position INTEGER NOT NULL UNIQUE, id TEXT PRIMARY KEY, cover TEXT NOT NULL,
                      name TEXT NOT NULL, stack TEXT NOT NULL, intro TEXT NOT NULL, detail TEXT NOT NULL,
                      article TEXT REFERENCES articles(slug))
                    """);
            sql.execute("""
                    CREATE TABLE IF NOT EXISTS profile (
                      position INTEGER PRIMARY KEY CHECK(position = 0), name TEXT NOT NULL, title TEXT NOT NULL,
                      blog TEXT NOT NULL, description TEXT NOT NULL, github TEXT NOT NULL, source TEXT NOT NULL,
                      site TEXT NOT NULL, experience TEXT NOT NULL, region TEXT NOT NULL)
                    """);
            sql.execute("CREATE TABLE IF NOT EXISTS metadata (id INTEGER PRIMARY KEY CHECK(id = 1), revision TEXT NOT NULL, file_hash TEXT NOT NULL)");
            try (var row = sql.executeQuery("SELECT revision FROM metadata")) {
                fresh = !row.next();
            }
        }
        if (fresh) read();
    }

    ObjectNode read() throws Exception {
        return transact(null);
    }

    ObjectNode save(ObjectNode payload) throws Exception {
        return transact(payload);
    }

    private ObjectNode transact(ObjectNode payload) throws Exception {
        try (Connection db = DriverManager.getConnection(jdbc); var sql = db.createStatement()) {
            sql.execute("PRAGMA foreign_keys = ON");
            db.setAutoCommit(false);
            String revision = "", fileHash = "";
            try (var row = sql.executeQuery("SELECT revision,file_hash FROM metadata")) {
                if (row.next()) {
                    revision = row.getString(1);
                    fileHash = row.getString(2);
                }
            }
            if (!Files.isRegularFile(snapshot)) throw new ApiError(409, "请先恢复 src/content/blog.json");
            byte[] before = Files.readAllBytes(snapshot);
            String hash = digest(before);
            boolean external = !hash.equals(fileHash);
            if (payload != null && (external || !revision.equals(payload.path("revision").textValue()))) {
                throw new ApiError(409, "内容已在别处更新，请保留你的修改并刷新页面后重试");
            }
            if (payload == null && !external) {
                ObjectNode current = load(db).put("revision", revision);
                db.commit();
                return current;
            }

            // Only import on first use or after an external file change, retaining local drafts.
            if (external) {
                ObjectNode source;
                try {
                    source = JSON.readValue(before, ObjectNode.class);
                } catch (JsonProcessingException e) {
                    throw new ApiError(409, "blog.json 无法解析，请检查文件内容");
                }
                if (source == null || source.size() != 4)
                    throw new ApiError(409, "请检查 blog.json 的公开内容格式");
                source.set("drafts", rows(db, ARTICLE, "articles WHERE draft=1"));
                source.put("revision", revision);
                try {
                    Validation.validate(source, source, Main.covers(root));
                } catch (ApiError e) {
                    throw new ApiError(409, "blog.json 与本地数据无法合并，" + e.getMessage());
                }
                payload = source;
            }

            replace(db, payload);
            ObjectNode result = load(db).put("revision", UUID.randomUUID().toString());
            ObjectNode published = result.deepCopy().retain("articles", "projects", "categories", "profile");
            byte[] after = !external && !published.equals(JSON.readTree(before)) ? format(published) : null;
            try (var meta = db.prepareStatement("INSERT OR REPLACE INTO metadata VALUES (1,?,?)")) {
                meta.setString(1, result.get("revision").textValue());
                meta.setString(2, after == null ? hash : digest(after));
                meta.executeUpdate();
            }
            if (after != null) export(before, after);
            try {
                db.commit();
            } catch (SQLException failure) {
                if (after != null) export(after, before);
                throw failure;
            }
            return result;
        }
    }

    private static String digest(byte[] data) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
    }

    private static byte[] format(ObjectNode published) throws IOException {
        var indent = new DefaultIndenter("  ", "\n");
        var printer = new DefaultPrettyPrinter()
                .withObjectIndenter(indent).withArrayIndenter(indent)
                .withSeparators(Separators.createDefaultInstance()
                        .withObjectFieldValueSpacing(Separators.Spacing.AFTER)
                        .withArrayEmptySeparator("").withObjectEmptySeparator(""));
        return (JSON.writer(printer).writeValueAsString(published) + "\n").getBytes(StandardCharsets.UTF_8);
    }

    private void export(byte[] expected, byte[] next) throws IOException {
        Path temp = Files.createTempFile(snapshot.getParent(), ".blog-", ".tmp");
        try {
            Files.write(temp, next);
            if (!Arrays.equals(Files.readAllBytes(snapshot), expected))
                throw new ApiError(409, "blog.json 刚刚发生变化，请刷新后重试");
            Files.move(temp, snapshot, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(temp);
        }
    }

    private static ObjectNode load(Connection db) throws Exception {
        ObjectNode data = JSON.createObjectNode();
        data.set("articles", rows(db, ARTICLE, "articles WHERE draft=0"));
        data.set("projects", rows(db, PROJECT, "projects"));
        ArrayNode categories = data.putArray("categories");
        try (var sql = db.createStatement(); var rs = sql.executeQuery("SELECT name FROM categories ORDER BY position")) {
            while (rs.next()) categories.add(rs.getString(1));
        }
        data.set("profile", rows(db, PROFILE, "profile").get(0));
        data.set("drafts", rows(db, ARTICLE, "articles WHERE draft=1"));
        return data;
    }

    // Column lists and table expressions are constants. Only values come from the editor.
    private static ArrayNode rows(Connection db, String fields, String from) throws Exception {
        ArrayNode rows = JSON.createArrayNode();
        String[] keys = fields.split(",");
        try (var sql = db.createStatement(); var rs = sql.executeQuery("SELECT " + fields + " FROM " + from + " ORDER BY position")) {
            while (rs.next()) {
                var item = rows.addObject();
                for (String key : keys) {
                    String value = rs.getString(key);
                    if (key.equals("markdown") && value == null) continue;
                    if (key.equals("chapters")) item.set(key, JSON.readTree(value));
                    else item.put(key, value == null ? "" : value);
                }
            }
        }
        return rows;
    }

    private static void replace(Connection db, ObjectNode data) throws SQLException {
        try (var sql = db.createStatement()) {
            sql.executeUpdate("DELETE FROM projects");
            sql.executeUpdate("DELETE FROM articles");
            sql.executeUpdate("DELETE FROM categories");
            sql.executeUpdate("DELETE FROM profile");
        }
        try (var insert = db.prepareStatement("INSERT INTO categories VALUES (?,?)")) {
            int index = 0;
            for (var category : data.get("categories")) {
                insert.setInt(1, index++);
                insert.setString(2, category.textValue());
                insert.addBatch();
            }
            insert.executeBatch();
        }
        insert(db, "articles", ARTICLE, data.get("articles"), 0);
        insert(db, "articles", ARTICLE, data.get("drafts"), 1);
        insert(db, "projects", PROJECT, data.get("projects"), null);
        insert(db, "profile", PROFILE, List.of(data.get("profile")), null);
    }

    private static void insert(Connection db, String table, String fields, Iterable<JsonNode> rows, Integer draft)
            throws SQLException {
        String[] keys = fields.split(",");
        String columns = draft == null ? "position," : "position,draft,";
        String prefix = draft == null ? "?" : "?," + draft;
        String query = "INSERT INTO " + table + "(" + columns + fields + ") VALUES (" + prefix + ",?".repeat(keys.length) + ")";
        try (var insert = db.prepareStatement(query)) {
            int index = 0;
            for (var row : rows) {
                insert.setInt(1, index++);
                for (int i = 0; i < keys.length; i++) {
                    String key = keys[i];
                    String value = key.equals("chapters") ? row.get(key).toString() : row.path(key).textValue();
                    insert.setString(i + 2, key.equals("article") && value.isEmpty() ? null : value);
                }
                insert.addBatch();
            }
            insert.executeBatch();
        }
    }
}
