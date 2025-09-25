package com.ssafy.spark.domain.crawling.youtube2;

import com.ssafy.spark.domain.crawling.instagram.dto.ContentRawData;
import com.ssafy.spark.domain.crawling.youtube2.service.YoutubeVideoDetailCrawler;
import com.ssafy.spark.domain.crawling.youtube2.service.YoutubeShortsDetailCrawler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/youtube")
@RequiredArgsConstructor
public class YoutubeController {

    private final YoutubeVideoDetailCrawler videoDetailCrawler;
    private final YoutubeShortsDetailCrawler shortsDetailCrawler;


    /**
     * YouTube VIDEO_LONG 타입 크롤링 및 MySQL 저장
     */
    @PostMapping("/video-long/crawl")
    public String crawlVideoLong(@RequestParam Integer platformAccountId) {
        try {
            log.info("YouTube VIDEO_LONG 크롤링 요청: platformAccountId: {}", platformAccountId);

            List<ContentRawData> contentDataList = videoDetailCrawler.crawlVideoDetails(platformAccountId);

            return String.format("{\n" +
                "    \"status\": \"success\",\n" +
                "    \"message\": \"VIDEO_LONG 크롤링 및 저장 완료\",\n" +
                "    \"contentType\": \"VIDEO_LONG\",\n" +
                "    \"platformAccountId\": %d,\n" +
                "    \"processedCount\": %d\n" +
                "}", platformAccountId, contentDataList.size());

        } catch (Exception e) {
            log.error("VIDEO_LONG 크롤링 실패: {}", e);
            return String.format("{\n" +
                "    \"status\": \"failed\",\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }

    /**
     * YouTube VIDEO_SHORT 타입 크롤링 및 MySQL 저장
     */
    @PostMapping("/video-short/crawl")
    public String crawlVideoShort(@RequestParam Integer platformAccountId) {
        try {
            log.info("YouTube VIDEO_SHORT 크롤링 요청: platformAccountId: {}", platformAccountId);

            List<ContentRawData> contentDataList = shortsDetailCrawler.crawlShortsDetails(platformAccountId);

            return String.format("{\n" +
                "    \"status\": \"success\",\n" +
                "    \"message\": \"VIDEO_SHORT 크롤링 및 저장 완료\",\n" +
                "    \"contentType\": \"VIDEO_SHORT\",\n" +
                "    \"platformAccountId\": %d,\n" +
                "    \"processedCount\": %d\n" +
                "}", platformAccountId, contentDataList.size());

        } catch (Exception e) {
            log.error("VIDEO_SHORT 크롤링 실패: {}", e);
            return String.format("{\n" +
                "    \"status\": \"failed\",\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }

    /**
     * YouTube POST 타입 크롤링 및 MySQL 저장
     */
    @PostMapping("/post/crawl")
    public String crawlPost(@RequestParam Integer platformAccountId) {
        try {
            log.info("YouTube POST 크롤링 요청: platformAccountId: {}", platformAccountId);

            // TODO: POST 타입 크롤링 메서드 구현 필요
            // List<ContentRawData> contentDataList = videoDetailCrawler.crawlCommunityPosts(platformAccountId);

            return String.format("{\n" +
                "    \"status\": \"not_implemented\",\n" +
                "    \"message\": \"POST 타입 크롤링 기능은 아직 구현되지 않았습니다\",\n" +
                "    \"contentType\": \"POST\",\n" +
                "    \"platformAccountId\": %d\n" +
                "}", platformAccountId);

        } catch (Exception e) {
            log.error("POST 타입 크롤링 실패: {}", e);
            return String.format("{\n" +
                "    \"status\": \"failed\",\n" +
                "    \"error\": \"%s\"\n" +
                "}", e.getMessage());
        }
    }
}