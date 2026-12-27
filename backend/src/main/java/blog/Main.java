package blog;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;

public final class Main {
    static final ObjectMapper JSON = new ObjectMapper().enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS,
            DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY);
    private final Path root;
    private final BlogStore store;
    private final String token;

    private Main(Path root, String token) throws Exception {
        this.root = root;
        this.token = token;
        store = new BlogStore(root);
    }

    public static void main(String[] args) throws Exception {
        String token = System.getenv("BLOG_ADMIN_TOKEN");
        if (token == null || token.isBlank()) throw new IllegalStateException("请通过 pnpm admin 启动服务");
        Main app = new Main(Path.of(args[0]), token);
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", app::handle);
        server.start();
        System.out.println("READY " + server.getAddress().getPort());
        // Vite owns stdin. Closing the parent also shuts down this private listener.
        while (System.in.read() != -1) { }
        server.stop(0);
    }

    private void handle(HttpExchange request) throws IOException {
        int status = 200;
        ObjectNode response;
        try {
            if (!token.equals(request.getRequestHeaders().getFirst("X-Admin-Token"))) {
                throw new ApiError(403, "拒绝访问");
            }
            response = route(request);
        } catch (ApiError e) {
            status = e.status;
            response = JSON.createObjectNode().put("error", e.getMessage());
        } catch (Exception e) {
            e.printStackTrace();
            status = 500;
            response = JSON.createObjectNode().put("error", "读写失败，请检查 SQLite 数据库及终端日志");
        }
        byte[] json = JSON.writeValueAsBytes(response);
        request.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        request.sendResponseHeaders(status, json.length);
        try (var out = request.getResponseBody()) {
            out.write(json);
        }
    }

    private synchronized ObjectNode route(HttpExchange req) throws Exception {
        String path = req.getRequestURI().getRawPath();
        String method = req.getRequestMethod();
        if (path.equals("/cover") && method.equals("POST")) {
            return upload(body(req, "image/webp", 5));
        }
        if (path.startsWith("/cover/") && method.equals("DELETE")) {
            return delete(path.substring(7));
        }
        if (!path.equals("/") || !(method.equals("GET") || method.equals("PUT"))) {
            throw new ApiError(404, "管理接口不存在");
        }
        ObjectNode data = store.read();
        List<String> images = covers(root);
        if (method.equals("PUT")) {
            ObjectNode next;
            try {
                next = JSON.readValue(body(req, "application/json", 10), ObjectNode.class);
            } catch (JsonProcessingException e) {
                throw new ApiError(400, "JSON 格式不正确");
            }
            Validation.validate(next, data, images);
            data = store.save(next);
        }
        return data.set("covers", JSON.valueToTree(images));
    }

    private static byte[] body(HttpExchange req, String type, int megabytes) throws IOException {
        String actual = req.getRequestHeaders().getFirst("Content-Type");
        if (actual == null || !type.equals(actual.split(";")[0])) throw new ApiError(415, "请求格式不正确");
        int limit = megabytes * 1024 * 1024;
        byte[] bytes = req.getRequestBody().readNBytes(limit + 1);
        if (bytes.length > limit) throw new ApiError(413, "文件不能超过 " + megabytes + " MB");
        return bytes;
    }

    static List<String> covers(Path root) throws IOException {
        try (var files = Files.list(root.resolve("public/art"))) {
            return files.filter(Files::isRegularFile).map(path -> path.getFileName().toString())
                    .filter(name -> name.endsWith(".webp")).map(name -> name.substring(0, name.length() - 5))
                    .sorted().toList();
        }
    }

    private ObjectNode upload(byte[] bytes) throws Exception {
        if (bytes.length < 24 || !new String(bytes, 0, 4, StandardCharsets.US_ASCII).equals("RIFF")
                || ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN).getInt(4) != bytes.length - 8
                || !new String(bytes, 8, 8, StandardCharsets.US_ASCII).matches("WEBPVP8[ LX]")) {
            throw new ApiError(400, "请上传有效的 WebP 图片");
        }
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(bytes);
        String cover = "cover-" + HexFormat.of().formatHex(hash, 0, 12);
        Path file = root.resolve("public/art/" + cover + ".webp");
        if (!Files.exists(file)) Files.write(file, bytes, StandardOpenOption.CREATE_NEW);
        return JSON.createObjectNode().put("cover", cover);
    }

    private ObjectNode delete(String cover) throws Exception {
        if (!cover.matches("cover-[a-f0-9]{24}") || !covers(root).contains(cover)) {
            throw new ApiError(404, "封面不存在或属于内置图片");
        }
        ObjectNode data = store.read();
        for (String key : List.of("articles", "drafts", "projects")) {
            for (var item : data.get(key)) {
                if (item.path("cover").asText().equals(cover)) throw new ApiError(409, "此封面仍在使用中");
                if (item.path("markdown").asText().contains(cover)) throw new ApiError(409, "正文仍在使用此图片");
            }
        }
        Files.delete(root.resolve("public/art/" + cover + ".webp"));
        return JSON.createObjectNode().set("covers", JSON.valueToTree(covers(root)));
    }
}
