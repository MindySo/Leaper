package com.ssafy.spark.domain.crawling.youtube2.service;

import lombok.extern.slf4j.Slf4j;
import org.jsoup.Connection;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.concurrent.CompletableFuture;

@Slf4j
@Service
public class YoutubeHtmlCrawlerService {

    private static final String USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
    private static final int TIMEOUT = 30000; // 30초

    public CompletableFuture<Document> fetchChannelPage(String channelUrl) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                log.info("YouTube 채널 페이지 요청: {}", channelUrl);

                Document doc = Jsoup.connect(channelUrl)
                    .userAgent(USER_AGENT)
                    .timeout(TIMEOUT)
                    .followRedirects(true)
                    .get();

                log.info("채널 페이지 응답 성공: {}", channelUrl);
                return doc;

            } catch (IOException e) {
                log.error("채널 페이지 요청 실패: {}", channelUrl, e);
                throw new RuntimeException("채널 페이지 크롤링 실패: " + e.getMessage(), e);
            }
        });
    }

    public CompletableFuture<Document> fetchVideoPage(String videoUrl) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                log.info("YouTube 비디오 페이지 요청: {}", videoUrl);

                Document doc = Jsoup.connect(videoUrl)
                    .userAgent(USER_AGENT)
                    .timeout(TIMEOUT)
                    .followRedirects(true)
                    .get();

                log.info("비디오 페이지 응답 성공: {}", videoUrl);
                return doc;

            } catch (IOException e) {
                log.error("비디오 페이지 요청 실패: {}", videoUrl, e);
                throw new RuntimeException("비디오 페이지 크롤링 실패: " + e.getMessage(), e);
            }
        });
    }

    public CompletableFuture<String> fetchPageJson(String url) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                log.info("YouTube JSON 데이터 요청: {}", url);

                Connection.Response response = Jsoup.connect(url)
                    .userAgent(USER_AGENT)
                    .timeout(TIMEOUT)
                    .followRedirects(true)
                    .ignoreContentType(true)
                    .execute();

                String jsonData = response.body();
                log.info("JSON 데이터 응답 성공: {} bytes", jsonData.length());
                return jsonData;

            } catch (IOException e) {
                log.error("JSON 데이터 요청 실패: {}", url, e);
                throw new RuntimeException("JSON 데이터 크롤링 실패: " + e.getMessage(), e);
            }
        });
    }

    public String extractChannelIdFromUrl(String channelUrl) {
        try {
            // @handle 형태의 URL인 경우
            if (channelUrl.contains("/@")) {
                return channelUrl.substring(channelUrl.lastIndexOf("/@") + 2);
            }

            // /channel/UC... 형태의 URL인 경우
            if (channelUrl.contains("/channel/")) {
                return channelUrl.substring(channelUrl.lastIndexOf("/channel/") + 9);
            }

            // /c/... 또는 /user/... 형태의 URL인 경우
            if (channelUrl.contains("/c/") || channelUrl.contains("/user/")) {
                int lastSlash = channelUrl.lastIndexOf("/");
                return channelUrl.substring(lastSlash + 1);
            }

            log.warn("알 수 없는 채널 URL 형태: {}", channelUrl);
            return null;

        } catch (Exception e) {
            log.error("채널 ID 추출 실패: {}", channelUrl, e);
            return null;
        }
    }

    public String extractVideoIdFromUrl(String videoUrl) {
        try {
            // https://www.youtube.com/watch?v=VIDEO_ID 형태
            if (videoUrl.contains("watch?v=")) {
                return videoUrl.substring(videoUrl.indexOf("watch?v=") + 8);
            }

            // https://youtu.be/VIDEO_ID 형태
            if (videoUrl.contains("youtu.be/")) {
                return videoUrl.substring(videoUrl.lastIndexOf("/") + 1);
            }

            log.warn("알 수 없는 비디오 URL 형태: {}", videoUrl);
            return null;

        } catch (Exception e) {
            log.error("비디오 ID 추출 실패: {}", videoUrl, e);
            return null;
        }
    }

    public String normalizeChannelUrl(String input) {
        if (input == null || input.isEmpty()) {
            return null;
        }

        // 이미 완전한 YouTube URL인 경우 (www 있거나 없거나)
        if (input.startsWith("https://www.youtube.com/") || input.startsWith("https://youtube.com/")) {
            // www가 없으면 추가
            if (input.startsWith("https://youtube.com/")) {
                return input.replace("https://youtube.com/", "https://www.youtube.com/");
            }
            return input;
        }

        // http:// 인 경우 https로 변경
        if (input.startsWith("http://www.youtube.com/") || input.startsWith("http://youtube.com/")) {
            return input.replace("http://", "https://").replace("https://youtube.com/", "https://www.youtube.com/");
        }

        // @ 핸들인 경우
        if (input.startsWith("@")) {
            return "https://www.youtube.com/" + input;
        }

        // UC로 시작하는 채널 ID인 경우
        if (input.startsWith("UC")) {
            return "https://www.youtube.com/channel/" + input;
        }

        // 그 외의 경우 @ 핸들로 처리
        return "https://www.youtube.com/@" + input;
    }
}