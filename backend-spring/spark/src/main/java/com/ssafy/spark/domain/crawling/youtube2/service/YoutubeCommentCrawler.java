package com.ssafy.spark.domain.crawling.youtube2.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class YoutubeCommentCrawler {

    private final YoutubeHtmlCrawlerService htmlCrawlerService;

    public Map<String, Object> crawlVideoComments(String videoId, Integer contentId, Integer platformAccountId, String contentUrl) {
        try {
            log.info("비디오 댓글 크롤링 시작: {}", videoId);

            String videoUrl = "https://www.youtube.com/watch?v=" + videoId;
            CompletableFuture<Document> documentFuture = htmlCrawlerService.fetchVideoPage(videoUrl);
            Document document = documentFuture.get();

            List<Map<String, Object>> comments = parseComments(document);

            Map<String, Object> commentData = new HashMap<>();
            commentData.put("contentId", contentId);
            commentData.put("platformAccountId", platformAccountId);
            commentData.put("contentUrl", contentUrl);
            commentData.put("commentsCount", comments.size());
            commentData.put("comments", comments);
            commentData.put("crawledAt", Instant.now().toString());

            log.info("비디오 댓글 크롤링 완료: {} ({}개 댓글)", videoId, comments.size());
            return commentData;

        } catch (Exception e) {
            log.error("비디오 댓글 크롤링 실패: {}", videoId, e);

            // 실패해도 빈 댓글 데이터 반환
            Map<String, Object> commentData = new HashMap<>();
            commentData.put("contentId", contentId);
            commentData.put("platformAccountId", platformAccountId);
            commentData.put("contentUrl", contentUrl);
            commentData.put("commentsCount", 0);
            commentData.put("comments", new ArrayList<>());
            commentData.put("crawledAt", Instant.now().toString());
            return commentData;
        }
    }

    private List<Map<String, Object>> parseComments(Document doc) {
        List<Map<String, Object>> comments = new ArrayList<>();

        try {
            // 페이지 내 스크립트에서 댓글 데이터 찾기
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                // 댓글 관련 JSON 데이터 찾기
                if (scriptContent.contains("commentRenderer") || scriptContent.contains("\"contents\":")) {
                    comments.addAll(extractCommentsFromScript(scriptContent));
                    if (comments.size() >= 50) break; // 최대 50개만
                }
            }

        } catch (Exception e) {
            log.warn("댓글 파싱 중 오류", e);
        }

        return comments;
    }

    private List<Map<String, Object>> extractCommentsFromScript(String scriptContent) {
        List<Map<String, Object>> comments = new ArrayList<>();

        try {
            // 간단한 패턴으로 댓글 텍스트와 작성자 찾기
            Pattern textPattern = Pattern.compile("\"text\":\\\"([^\"]{10,})\\\""); // 10자 이상만
            Pattern authorPattern = Pattern.compile("\"authorDisplayName\":\\\"([^\"]+)\\\"");

            Matcher textMatcher = textPattern.matcher(scriptContent);
            Matcher authorMatcher = authorPattern.matcher(scriptContent);

            List<String> texts = new ArrayList<>();
            List<String> authors = new ArrayList<>();

            while (textMatcher.find() && texts.size() < 50) {
                String text = textMatcher.group(1);
                if (!text.contains("http") && !text.contains("www")) { // URL이 포함된 텍스트 제외
                    texts.add(text);
                }
            }

            while (authorMatcher.find() && authors.size() < 50) {
                authors.add(authorMatcher.group(1));
            }

            // 텍스트와 작성자를 매칭
            int matchCount = Math.min(texts.size(), authors.size());
            for (int i = 0; i < matchCount; i++) {
                Map<String, Object> comment = new HashMap<>();
                comment.put("accountNickname", authors.get(i));
                comment.put("externalCommentId", generateCommentId());
                comment.put("text", texts.get(i).replaceAll("\\\\n", "\n").replaceAll("\\\\\"", "\""));
                comment.put("likesCount", 0L);
                comment.put("publishedAt", Instant.now().toString());

                comments.add(comment);
            }

        } catch (Exception e) {
            log.warn("댓글 추출 중 오류", e);
        }

        return comments;
    }

    private String generateCommentId() {
        return "yt_" + System.currentTimeMillis() + "_" + (int)(Math.random() * 1000);
    }
}