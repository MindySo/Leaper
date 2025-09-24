package com.ssafy.spark.domain.crawling.youtube2;

import com.ssafy.spark.domain.crawling.youtube2.dto.ChannelRawData;
import com.ssafy.spark.domain.crawling.youtube2.service.YoutubeChannelParser;
import com.ssafy.spark.domain.crawling.youtube2.service.YoutubeHtmlCrawlerService;
import com.ssafy.spark.domain.crawling.youtube2.service.YoutubeVideoListParser;
import com.ssafy.spark.domain.crawling.youtube2.service.YoutubeContinuationCrawler;
import com.ssafy.spark.domain.crawling.youtube2.service.YoutubeVideoDetailCrawler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.nodes.Document;
import org.springframework.web.bind.annotation.*;

import java.util.concurrent.CompletableFuture;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/youtube")
@RequiredArgsConstructor
public class YoutubeController {

    private final YoutubeHtmlCrawlerService htmlCrawlerService;
    private final YoutubeChannelParser channelParser;
    private final YoutubeVideoListParser videoListParser;
    private final YoutubeContinuationCrawler continuationCrawler;
    private final YoutubeVideoDetailCrawler videoDetailCrawler;

    /**
     * 채널 URL을 받아서 채널 정보를 크롤링
     */
    @PostMapping("/channel/crawl")
    @ResponseBody
    public String crawlChannelInfo(@RequestParam String channelUrl) {
        try {
            log.info("YouTube 채널 크롤링 요청: {}", channelUrl);

            // URL 정규화
            String normalizedUrl = htmlCrawlerService.normalizeChannelUrl(channelUrl);
            log.info("정규화된 채널 URL: {}", normalizedUrl);

            // HTML 페이지 가져오기
            CompletableFuture<Document> documentFuture = htmlCrawlerService.fetchChannelPage(normalizedUrl);
            Document document = documentFuture.get();

            // 채널 정보 파싱
            ChannelRawData channelData = channelParser.parseChannelInfo(document, normalizedUrl);

            log.info("채널 크롤링 완료: {}", channelData.getChannelName());

            // JSON 형태로 결과 반환
            return String.format("{\n" +
                "    \"status\": \"success\",\n" +
                "    \"data\": {\n" +
                "        \"channelId\": \"%s\",\n" +
                "        \"channelName\": \"%s\",\n" +
                "        \"channelHandle\": \"%s\",\n" +
                "        \"channelUrl\": \"%s\",\n" +
                "        \"description\": \"%s\",\n" +
                "        \"profileImageUrl\": \"%s\",\n" +
                "        \"subscriberCount\": %d\n" +
                "    }\n" +
                "}",
                channelData.getChannelId() != null ? channelData.getChannelId() : "",
                channelData.getChannelName() != null ? channelData.getChannelName() : "",
                channelData.getChannelHandle() != null ? channelData.getChannelHandle() : "",
                channelData.getChannelUrl() != null ? channelData.getChannelUrl() : "",
                channelData.getDescription() != null ? channelData.getDescription().replace("\"", "\\\"") : "",
                channelData.getProfileImageUrl() != null ? channelData.getProfileImageUrl() : "",
                channelData.getSubscriberCount() != null ? channelData.getSubscriberCount() : 0L
            );

        } catch (Exception e) {
            log.error("채널 크롤링 실패: {}", channelUrl, e);
            return String.format("{\n" +
                "    \"status\": \"failed\",\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }

    /**
     * 채널 URL에서 채널 ID 추출 테스트
     */
    @GetMapping("/channel/extract-id")
    @ResponseBody
    public String extractChannelId(@RequestParam String channelUrl) {
        try {
            String channelId = htmlCrawlerService.extractChannelIdFromUrl(channelUrl);
            String normalizedUrl = htmlCrawlerService.normalizeChannelUrl(channelUrl);

            return String.format("{\n" +
                "    \"originalUrl\": \"%s\",\n" +
                "    \"normalizedUrl\": \"%s\",\n" +
                "    \"extractedId\": \"%s\"\n" +
                "}", channelUrl, normalizedUrl, channelId != null ? channelId : "null");

        } catch (Exception e) {
            log.error("채널 ID 추출 실패: {}", channelUrl, e);
            return String.format("{\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }

    /**
     * 채널의 비디오 목록 크롤링
     */
    @PostMapping("/channel/videos")
    @ResponseBody
    public String crawlChannelVideos(@RequestParam String channelUrl) {
        try {
            log.info("YouTube 채널 비디오 목록 크롤링 요청: {}", channelUrl);

            // URL을 비디오 목록 페이지로 변환
            String normalizedUrl = htmlCrawlerService.normalizeChannelUrl(channelUrl);
            String videosUrl = normalizedUrl + "/videos";

            log.info("비디오 목록 페이지 URL: {}", videosUrl);

            // HTML 페이지 가져오기
            CompletableFuture<Document> documentFuture = htmlCrawlerService.fetchChannelPage(videosUrl);
            Document document = documentFuture.get();

            // 비디오 ID 목록 파싱
            List<String> videoIds = videoListParser.parseVideoIds(document);

            log.info("비디오 목록 크롤링 완료: {}개", videoIds.size());

            // JSON 형태로 결과 반환
            StringBuilder jsonBuilder = new StringBuilder();
            jsonBuilder.append("{\n");
            jsonBuilder.append("    \"status\": \"success\",\n");
            jsonBuilder.append("    \"channelUrl\": \"").append(normalizedUrl).append("\",\n");
            jsonBuilder.append("    \"videoCount\": ").append(videoIds.size()).append(",\n");
            jsonBuilder.append("    \"videos\": [\n");

            for (int i = 0; i < videoIds.size(); i++) {
                String videoId = videoIds.get(i);
                jsonBuilder.append("        {\n");
                jsonBuilder.append("            \"videoId\": \"").append(videoId).append("\",\n");
                jsonBuilder.append("            \"videoUrl\": \"https://www.youtube.com/watch?v=").append(videoId).append("\"\n");
                jsonBuilder.append("        }");

                if (i < videoIds.size() - 1) {
                    jsonBuilder.append(",");
                }
                jsonBuilder.append("\n");
            }

            jsonBuilder.append("    ]\n");
            jsonBuilder.append("}");

            return jsonBuilder.toString();

        } catch (Exception e) {
            log.error("채널 비디오 목록 크롤링 실패: {}", channelUrl, e);
            return String.format("{\n" +
                "    \"status\": \"failed\",\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }

    /**
     * 채널의 모든 비디오 목록 크롤링 (continuation 토큰 사용)
     */
    @PostMapping("/channel/videos/all")
    @ResponseBody
    public String crawlAllChannelVideos(@RequestParam String channelUrl,
                                      @RequestParam(defaultValue = "1000") int maxVideos) {
        try {
            log.info("YouTube 채널 전체 비디오 크롤링 요청: {}, 최대: {}개", channelUrl, maxVideos);

            // URL 정규화
            String normalizedUrl = htmlCrawlerService.normalizeChannelUrl(channelUrl);

            // 전체 비디오 크롤링 (continuation 토큰 사용)
            List<String> allVideoIds = continuationCrawler.crawlAllVideos(normalizedUrl, maxVideos);

            log.info("전체 비디오 크롤링 완료: {}개", allVideoIds.size());

            // JSON 형태로 결과 반환
            StringBuilder jsonBuilder = new StringBuilder();
            jsonBuilder.append("{\n");
            jsonBuilder.append("    \"status\": \"success\",\n");
            jsonBuilder.append("    \"channelUrl\": \"").append(normalizedUrl).append("\",\n");
            jsonBuilder.append("    \"maxVideos\": ").append(maxVideos).append(",\n");
            jsonBuilder.append("    \"actualVideoCount\": ").append(allVideoIds.size()).append(",\n");
            jsonBuilder.append("    \"videos\": [\n");

            for (int i = 0; i < allVideoIds.size(); i++) {
                String videoId = allVideoIds.get(i);
                jsonBuilder.append("        {\n");
                jsonBuilder.append("            \"videoId\": \"").append(videoId).append("\",\n");
                jsonBuilder.append("            \"videoUrl\": \"https://www.youtube.com/watch?v=").append(videoId).append("\"\n");
                jsonBuilder.append("        }");

                if (i < allVideoIds.size() - 1) {
                    jsonBuilder.append(",");
                }
                jsonBuilder.append("\n");
            }

            jsonBuilder.append("    ],\n");
            jsonBuilder.append("    \"note\": \"continuation 토큰을 사용한 전체 비디오 크롤링\"\n");
            jsonBuilder.append("}");

            return jsonBuilder.toString();

        } catch (Exception e) {
            log.error("전체 비디오 크롤링 실패: {}", channelUrl, e);
            return String.format("{\n" +
                "    \"status\": \"failed\",\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }

    /**
     * 비디오 상세정보 크롤링 및 MySQL 저장
     */
    @PostMapping("/videos/crawl-details")
    @ResponseBody
    public String crawlVideoDetails(@RequestParam String channelUrl,
                                   @RequestParam Integer platformAccountId,
                                   @RequestParam(defaultValue = "10") int maxVideos) {
        try {
            log.info("YouTube 비디오 상세정보 크롤링 요청: {}, platformAccountId: {}, maxVideos: {}",
                     channelUrl, platformAccountId, maxVideos);

            // URL 정규화
            String normalizedUrl = htmlCrawlerService.normalizeChannelUrl(channelUrl);

            // 비디오 ID 목록 가져오기 (continuation 토큰 사용)
            List<String> videoIds = continuationCrawler.crawlAllVideos(normalizedUrl, maxVideos);

            if (videoIds.isEmpty()) {
                return String.format("{\n" +
                    "    \"status\": \"success\",\n" +
                    "    \"message\": \"크롤링된 비디오가 없습니다\",\n" +
                    "    \"processedCount\": 0\n" +
                    "}");
            }

            // 채널 ID 추출
            String channelId = htmlCrawlerService.extractChannelIdFromUrl(normalizedUrl);

            // 비디오 상세정보 크롤링 및 MySQL 저장
            videoDetailCrawler.crawlVideoDetails(videoIds, channelId, platformAccountId);

            return String.format("{\n" +
                "    \"status\": \"success\",\n" +
                "    \"message\": \"비디오 상세정보 크롤링 및 저장 완료\",\n" +
                "    \"channelUrl\": \"%s\",\n" +
                "    \"platformAccountId\": %d,\n" +
                "    \"totalVideos\": %d,\n" +
                "    \"processedCount\": %d\n" +
                "}", normalizedUrl, platformAccountId, videoIds.size(), videoIds.size());

        } catch (Exception e) {
            log.error("비디오 상세정보 크롤링 실패: {}", channelUrl, e);
            return String.format("{\n" +
                "    \"status\": \"failed\",\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }

    /**
     * 단순 HTML 가져오기 테스트
     */
    @GetMapping("/test/fetch-html")
    @ResponseBody
    public String testFetchHtml(@RequestParam String url) {
        try {
            log.info("HTML 페이지 테스트 요청: {}", url);

            CompletableFuture<Document> documentFuture = htmlCrawlerService.fetchChannelPage(url);
            Document document = documentFuture.get();

            String title = document.title();
            int scriptCount = document.select("script").size();

            return String.format("{\n" +
                "    \"status\": \"success\",\n" +
                "    \"title\": \"%s\",\n" +
                "    \"scriptCount\": %d,\n" +
                "    \"bodyLength\": %d\n" +
                "}", title, scriptCount, document.body().text().length());

        } catch (Exception e) {
            log.error("HTML 테스트 실패: {}", url, e);
            return String.format("{\n" +
                "    \"status\": \"failed\",\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }
}