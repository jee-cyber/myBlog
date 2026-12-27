package blog;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

final class Validation {
    static void validate(ObjectNode data, ObjectNode current, List<String> covers) {
        object(data, "articles", "projects", "categories", "profile", "drafts", "covers", "revision");
        text(data.get("revision"), "revision");
        ObjectNode profile = object(data.get("profile"), "name", "title", "blog", "description",
                "github", "source", "site", "experience", "region");
        for (String key : List.of("name", "title", "blog", "description", "experience", "region")) {
            required(profile, key);
        }
        for (String key : List.of("github", "source")) {
            try {
                URI url = new URI(required(profile, key));
                if (!"https".equalsIgnoreCase(url.getScheme()) || url.getHost() == null || url.getPort() > 65535)
                    throw bad("请填写有效的 HTTPS 链接（" + key + "）");
            } catch (URISyntaxException e) {
                throw bad("请填写有效的 HTTPS 链接（" + key + "）");
            }
        }
        if (!required(profile, "site").equals(current.path("profile").path("site").textValue()))
            throw bad("后台不能更改部署地址");

        Set<String> categories = new HashSet<>();
        ArrayNode names = array(data, "categories");
        for (int i = 0; i < names.size(); i++) {
            String name = nonempty(names.get(i), "分类名称");
            if (name.equals("全部") || name.equals("已收藏")) throw bad("不能使用保留的分类名称");
            if (!categories.add(name)) throw bad("分类名称不能重复");
            names.set(i, name);
        }

        Set<String> images = new HashSet<>(covers);
        Set<String> published = new HashSet<>();
        validateArticles(array(data, "articles"), true, published, categories, images);
        validateArticles(array(data, "drafts"), false, new HashSet<>(published), categories, images);

        Set<String> projectIds = new HashSet<>();
        for (JsonNode item : array(data, "projects")) {
            ObjectNode project = object(item, "id", "cover", "name", "stack", "intro", "detail", "article");
            String id = identifier(project, "id");
            if (id.matches("app|main|navigation|command-title|hits|hit-[0-9]+"))
                throw bad("项目标识与站点锚点冲突，请换一个名称");
            if (!projectIds.add(id)) throw bad("项目标识不能重复");
            if (!images.contains(required(project, "cover"))) throw bad("项目封面不存在");
            for (String key : List.of("name", "stack", "intro", "detail")) required(project, key);
            String article = text(project.get("article"), "article");
            if (!article.isEmpty() && !published.contains(article)) throw bad("项目只能关联已发布的文章");
        }
    }

    private static void validateArticles(ArrayNode posts, boolean published, Set<String> slugs,
                                         Set<String> categories, Set<String> images) {
        for (JsonNode item : posts) {
            ObjectNode post = object(item, "slug", "cover", "title", "category", "keywords", "summary", "chapters", "date", "markdown");
            if (!slugs.add(identifier(post, "slug"))) throw bad("文章标识不能重复");
            if (!images.contains(required(post, "cover"))) throw bad("文章封面不存在");
            if (!categories.contains(required(post, "category"))) throw bad("文章分类不存在");
            required(post, "title");
            text(post.get("keywords"), "keywords");
            String date = text(post.get("date"), "date");
            if (!date.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")) throw bad("请输入有效的日期");
            try {
                LocalDate.parse(date);
            } catch (DateTimeParseException e) {
                throw bad("请输入有效的日期");
            }
            if (published) required(post, "summary");
            else text(post.get("summary"), "summary");
            if (post.has("markdown")) {
                // Leading spaces and trailing line breaks can be significant in Markdown.
                String markdown = text(post.get("markdown"), "markdown");
                if (published && markdown.isBlank()) throw bad("发布前请填写 Markdown 正文");
            }
            ArrayNode chapters = array(post, "chapters");
            if (published && chapters.isEmpty()) throw bad("发布前至少需要一章正文");
            for (JsonNode part : chapters) {
                ObjectNode chapter = object(part, "heading", "paragraphs", "code");
                if (published) required(chapter, "heading");
                else text(chapter.get("heading"), "heading");
                ArrayNode paragraphs = array(chapter, "paragraphs");
                if (published && paragraphs.isEmpty()) throw bad("每章至少需要一段正文");
                for (int i = 0; i < paragraphs.size(); i++) {
                    if (published) paragraphs.set(i, nonempty(paragraphs.get(i), "正文"));
                    else text(paragraphs.get(i), "正文");
                }
                if (chapter.has("code")) {
                    ObjectNode code = object(chapter.get("code"), "lang", "text");
                    if (!"typescript".equals(text(code.get("lang"), "lang"))) throw bad("代码仅支持 TypeScript");
                    String snippet = text(code.get("text"), "text");
                    if (published && snippet.isBlank()) throw bad("请填写代码或移除代码块");
                }
            }
        }
    }

    private static ObjectNode object(JsonNode node, String... fields) {
        if (!(node instanceof ObjectNode value)) throw bad("请检查内容格式，应为对象");
        Set<String> allowed = Set.of(fields);
        for (var field : value.properties()) {
            if (!allowed.contains(field.getKey())) throw bad("内容中有不支持的字段（" + field.getKey() + "）");
        }
        return value;
    }

    private static ArrayNode array(ObjectNode parent, String key) {
        if (!(parent.get(key) instanceof ArrayNode list)) throw bad("请检查列表格式（" + key + "）");
        return list;
    }

    private static String text(JsonNode node, String field) {
        if (node == null || !node.isTextual()) throw bad("请填写文本（" + field + "）");
        return node.textValue();
    }

    private static String nonempty(JsonNode node, String field) {
        String value = text(node, field).strip();
        if (value.isEmpty()) throw bad("必填内容不能为空（" + field + "）");
        return value;
    }

    private static String required(ObjectNode parent, String key) {
        String value = nonempty(parent.get(key), key);
        parent.put(key, value);
        return value;
    }

    private static String identifier(ObjectNode parent, String key) {
        String id = required(parent, key);
        if (id.length() > 100 || !id.matches("[a-z0-9]+(?:-[a-z0-9]+)*"))
            throw bad("标识限 100 个字符，只能使用小写字母、数字和中间的连字符");
        return id;
    }

    private static ApiError bad(String message) {
        return new ApiError(400, message);
    }
}
