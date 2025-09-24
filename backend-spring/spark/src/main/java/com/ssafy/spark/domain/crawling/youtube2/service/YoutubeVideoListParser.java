package com.ssafy.spark.domain.crawling.youtube2.service;

import lombok.extern.slf4j.Slf4j;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
public class YoutubeVideoListParser {

    public List<String> parseVideoIds(Document doc) {
        List<String> videoIds = new ArrayList<>();

        try {
            log.info("YouTube 비디오 목록 파싱 시작");

            // 페이지 내 스크립트에서 비디오 ID들 찾기
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                // 다양한 패턴으로 비디오 ID 찾기
                videoIds.addAll(extractVideoIdsFromScript(scriptContent));
            }

            // 중복 제거
            videoIds = videoIds.stream().distinct().collect(Collectors.toList());

            log.info("비디오 ID 추출 완료: {}개", videoIds.size());
            return videoIds;

        } catch (Exception e) {
            log.error("비디오 목록 파싱 실패", e);
            return new ArrayList<>();
        }
    }

    private List<String> extractVideoIdsFromScript(String scriptContent) {
        List<String> videoIds = new ArrayList<>();

        // YouTube 비디오 ID 패턴들
        Pattern[] patterns = {
            Pattern.compile("\"videoId\":\"([a-zA-Z0-9_-]{11})\""),
            Pattern.compile("\"watchEndpoint\":\\{\"videoId\":\"([a-zA-Z0-9_-]{11})\""),
            Pattern.compile("\"/watch\\?v=([a-zA-Z0-9_-]{11})\""),
            Pattern.compile("\"url\":\"/watch\\?v=([a-zA-Z0-9_-]{11})"),
            Pattern.compile("watch\\?v=([a-zA-Z0-9_-]{11})")
        };

        for (Pattern pattern : patterns) {
            Matcher matcher = pattern.matcher(scriptContent);
            while (matcher.find()) {
                String videoId = matcher.group(1);
                if (isValidVideoId(videoId) && !videoIds.contains(videoId)) {
                    videoIds.add(videoId);
                }
            }
        }

        return videoIds;
    }

    private boolean isValidVideoId(String videoId) {
        // YouTube 비디오 ID는 11자리 영숫자와 '-', '_'로 구성
        return videoId != null &&
               videoId.length() == 11 &&
               videoId.matches("[a-zA-Z0-9_-]{11}");
    }

    public List<VideoBasicInfo> parseVideoBasicInfo(Document doc) {
        List<VideoBasicInfo> videos = new ArrayList<>();

        try {
            log.info("기본 비디오 정보 파싱 시작");

            // 페이지 내 스크립트에서 비디오 기본 정보 찾기
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                videos.addAll(extractVideoBasicInfoFromScript(scriptContent));
            }

            log.info("기본 비디오 정보 추출 완료: {}개", videos.size());
            return videos;

        } catch (Exception e) {
            log.error("기본 비디오 정보 파싱 실패", e);
            return new ArrayList<>();
        }
    }

    private List<VideoBasicInfo> extractVideoBasicInfoFromScript(String scriptContent) {
        List<VideoBasicInfo> videos = new ArrayList<>();

        try {
            // videoRenderer 패턴으로 비디오 정보 찾기
            Pattern videoPattern = Pattern.compile(
                "\"videoRenderer\":\\{[^}]*\"videoId\":\"([^\"]+)\"[^}]*\"title\":\\{[^}]*\"simpleText\":\"([^\"]+)\"",
                Pattern.DOTALL
            );

            Matcher matcher = videoPattern.matcher(scriptContent);
            while (matcher.find()) {
                String videoId = matcher.group(1);
                String title = matcher.group(2);

                if (isValidVideoId(videoId)) {
                    videos.add(new VideoBasicInfo(videoId, title));
                }
            }

        } catch (Exception e) {
            log.warn("비디오 기본 정보 추출 중 오류", e);
        }

        return videos;
    }

    public static class VideoBasicInfo {
        private String videoId;
        private String title;

        public VideoBasicInfo(String videoId, String title) {
            this.videoId = videoId;
            this.title = title;
        }

        public String getVideoId() { return videoId; }
        public String getTitle() { return title; }

        @Override
        public String toString() {
            return String.format("VideoBasicInfo{videoId='%s', title='%s'}", videoId, title);
        }
    }
}