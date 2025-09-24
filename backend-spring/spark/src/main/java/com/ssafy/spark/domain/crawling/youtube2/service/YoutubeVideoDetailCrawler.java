package com.ssafy.spark.domain.crawling.youtube2.service;

import com.microsoft.playwright.*;
import com.microsoft.playwright.options.AriaRole;
import com.ssafy.spark.domain.crawling.youtube2.dto.VideoRawData;
import com.ssafy.spark.domain.crawling.instagram.entity.Content;
import com.ssafy.spark.domain.crawling.youtube2.repository.YoutubeContentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.text.StringEscapeUtils;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Slf4j
@Service
@RequiredArgsConstructor
public class YoutubeVideoDetailCrawler {

    private final YoutubeHtmlCrawlerService htmlCrawlerService;
    private final YoutubeContentRepository contentRepository;

    private static final int DELAY_BETWEEN_REQUESTS = 500; // 0.5초
    private static final int SHORT_VIDEO_DURATION_SECONDS = 60;

    public List<VideoRawData> crawlVideoDetails(List<String> videoIds, String channelId, Integer platformAccountId) {
        List<VideoRawData> videoDataList = new ArrayList<>();

        log.info("비디오 상세정보 크롤링 시작: {}개 비디오", videoIds.size());

        for (String videoId : videoIds) {
            try {
                VideoRawData videoData = crawlSingleVideoDetail(videoId, channelId);
                if (videoData != null) {
                    videoDataList.add(videoData);

                    // MySQL에 저장
                    saveVideoToDatabase(videoData, platformAccountId);
                }
                // 요청 간격 조절
                Thread.sleep(DELAY_BETWEEN_REQUESTS);

                break;

            } catch (Exception e) {
                log.warn("비디오 상세정보 크롤링 실패: {}", videoId, e);
            }
        }

        log.info("비디오 상세정보 크롤링 완료: {}개", videoDataList.size());
        return videoDataList;
    }

    private VideoRawData crawlSingleVideoDetail(String videoId, String channelId) {
        try {
            String videoUrl = "https://www.youtube.com/watch?v=" + videoId;
            CompletableFuture<Document> documentFuture = htmlCrawlerService.fetchVideoPage(videoUrl);
            Document document = documentFuture.get();
//            System.out.println(document.outerHtml());

            return parseVideoDetail(document, videoId, channelId, videoUrl);

        } catch (Exception e) {
            log.error("비디오 상세정보 파싱 실패: {}", videoId, e);
            return null;
        }
    }

    private VideoRawData parseVideoDetail(Document doc, String videoId, String channelId, String videoUrl) {
        try {
            VideoRawData.VideoRawDataBuilder builder = VideoRawData.builder();

            builder.videoId(videoId);
            builder.channelId(channelId);
            builder.videoUrl(videoUrl);

            // 제목 추출
            String title = extractTitle(doc);
            builder.title(title);

            // 설명 추출
            String description = extractDescription(doc);
            builder.description(description);

            // 썸네일 URL 추출
            String thumbnailUrl = extractThumbnailUrl(doc);
            builder.thumbnailUrl(thumbnailUrl);

            // 게시일 추출
            String publishedAt = extractPublishedAt(doc);
            builder.publishedAt(publishedAt);

            // 재생시간 추출
            String duration = extractDuration(doc);
            builder.duration(duration);

            // 조회수 추출
            Long viewCount = extractViewCount(doc);
            builder.viewCount(viewCount);

            // 좋아요 수 추출
            Long likeCount = extractLikeCount(doc);
            builder.likeCount(likeCount);

            // 댓글 수 추출 (추정치)
            Long commentCount = extractCommentCount(doc);
            builder.commentCount(commentCount);

            // 카테고리 ID 추출
            String categoryId = extractCategoryId(doc);
            builder.categoryId(categoryId);

            // 태그 추출
            String[] tags = extractTags(doc);
            builder.tags(tags);

            // 언어 설정 추출
            String defaultLanguage = extractDefaultLanguage(doc);
            builder.defaultLanguage(defaultLanguage);

            String defaultAudioLanguage = extractDefaultAudioLanguage(doc);
            builder.defaultAudioLanguage(defaultAudioLanguage);

            // 아동용 콘텐츠 여부
            Boolean madeForKids = extractMadeForKids(doc);
            builder.madeForKids(madeForKids);

            // 댓글 20개 가져오기 (옵션)
            String continuation = extractCommentContinuationToken(doc);
            log.info("댓글 continuation token: {}", continuation);
            if (continuation != null) {
                String apiKey = extractApiKey(doc); // ytcfg에서 API key 추출
                log.info("INNERTUBE_API_KEY: {}", apiKey);
                List<String> firstComments = fetchFirstComments(continuation, apiKey);
                log.info("댓글 샘플 {}개: {}", firstComments.size(), firstComments);
            }

            return builder.build();

        } catch (Exception e) {
            log.error("비디오 상세정보 파싱 중 오류", e);
            return null;
        }
    }

    private String extractCommentContinuationToken(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("engagement-panel-comments-section")) {
                    Pattern pattern = Pattern.compile("\"continuationCommand\"\\s*:\\s*\\{[^}]*\"token\"\\s*:\\s*\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return matcher.group(1);
                    }
                }
            }

        } catch (Exception e) {
            log.warn("댓글 continuation 토큰 추출 실패", e);
        }
        return null;
    }

    private String extractApiKey(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("INNERTUBE_API_KEY")) {
                    Pattern pattern = Pattern.compile("\"INNERTUBE_API_KEY\":\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return matcher.group(1);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("API Key 추출 실패", e);
        }
        return null;
    }

    private List<String> fetchFirstComments(String continuation, String apiKey) {
        List<String> comments = new ArrayList<>();
        try {
            String url = "https://www.youtube.com/youtubei/v1/next?key=" + apiKey;
            String payload = "{\n" +
                    "  \"context\": {\n" +
                    "    \"client\": {\n" +
                    "      \"hl\": \"ko\",\n" +
                    "      \"gl\": \"KR\",\n" +
                    "      \"clientName\": \"WEB\",\n" +
                    "      \"clientVersion\": \"2.20250923.01.00\"\n" +
                    "    }\n" +
                    "  },\n" +
                    "  \"continuation\": \"" + continuation + "\"\n" +
                    "}";

            HttpClient client = HttpClient.newHttpClient();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            ObjectMapper mapper = new ObjectMapper();
            JsonNode root = mapper.readTree(response.body());

            // 🔥 새로운 구조: entityKey 기반
            for (JsonNode payloadNode : root.findValues("commentEntityPayload")) {
                JsonNode props = payloadNode.path("properties");
                String text = props.path("content").path("content").asText();
                String author = payloadNode.path("author").path("displayName").asText();
                String published = props.path("publishedTime").asText();
                String likeCount = payloadNode.path("toolbar").path("likeCountLiked").asText();

                comments.add(String.format("[%s] %s (👍 %s, %s)", author, text, likeCount, published));

                if (comments.size() >= 20) break;
            }

        } catch (Exception e) {
            log.error("댓글 가져오기 실패", e);
        }
        return comments;
    }



    private String extractTitle(Document doc) {
        try {
            // 메타태그에서 제목 추출
            Element titleMeta = doc.selectFirst("meta[property=og:title]");
            if (titleMeta != null) {
                return titleMeta.attr("content");
            }

            // title 태그에서 추출
            Element title = doc.selectFirst("title");
            if (title != null) {
                String titleText = title.text();
                if (titleText.contains(" - YouTube")) {
                    return titleText.replace(" - YouTube", "");
                }
                return titleText;
            }

            return "Unknown Title";
        } catch (Exception e) {
            log.warn("제목 추출 실패", e);
            return "Unknown Title";
        }
    }

    private String extractDescription(Document doc) {
        try {
            // 스크립트에서 description 찾기
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"shortDescription\"")) {
                    Pattern pattern = Pattern.compile("\"shortDescription\":\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return matcher.group(1).replaceAll("\\\\n", "\n").replaceAll("\\\\\"", "\"");
                    }
                }
            }

            // 메타태그에서 설명 추출
            Element descMeta = doc.selectFirst("meta[name=description]");
            if (descMeta != null) {
                return descMeta.attr("content");
            }

            return "";
        } catch (Exception e) {
            log.warn("설명 추출 실패", e);
            return "";
        }
    }

    private String extractThumbnailUrl(Document doc) {
        try {
            Element imageMeta = doc.selectFirst("meta[property=og:image]");
            if (imageMeta != null) {
                return imageMeta.attr("content");
            }
            return null;
        } catch (Exception e) {
            log.warn("썸네일 URL 추출 실패", e);
            return null;
        }
    }

    private String extractPublishedAt(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"publishDate\"")) {
                    Pattern pattern = Pattern.compile("\"publishDate\":\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return matcher.group(1);
                    }
                }
            }
            return null;
        } catch (Exception e) {
            log.warn("게시일 추출 실패", e);
            return null;
        }
    }

    private String extractDuration(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"lengthSeconds\"")) {
                    Pattern pattern = Pattern.compile("\"lengthSeconds\":\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        String lengthSeconds = matcher.group(1);
                        return formatDurationFromSeconds(lengthSeconds);
                    }
                }
            }
            return null;
        } catch (Exception e) {
            log.warn("재생시간 추출 실패", e);
            return null;
        }
    }

    private String formatDurationFromSeconds(String lengthSecondsStr) {
        try {
            int totalSeconds = Integer.parseInt(lengthSecondsStr);
            int hours = totalSeconds / 3600;
            int minutes = (totalSeconds % 3600) / 60;
            int seconds = totalSeconds % 60;

            if (hours > 0) {
                return String.format("PT%dH%dM%dS", hours, minutes, seconds);
            } else {
                return String.format("PT%dM%dS", minutes, seconds);
            }
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private Long extractViewCount(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"viewCount\"")) {
                    Pattern pattern = Pattern.compile("\"viewCount\":\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return Long.parseLong(matcher.group(1));
                    }
                }
            }
            return 0L;
        } catch (Exception e) {
            log.warn("조회수 추출 실패", e);
            return 0L;
        }
    }

    private Long extractLikeCount(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                // 새 구조: toggledButtonViewModel 안의 title
                if (scriptContent.contains("\"toggledButtonViewModel\"")) {
                    Pattern pattern = Pattern.compile("\"toggledButtonViewModel\".*?\"title\":\"([^\"]+)\"", Pattern.DOTALL);
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        String likeCountStr = matcher.group(1);

                        // 숫자/단위 변환
                        return parseFormattedCount(likeCountStr);
                    }
                }
            }
            return 0L;
        } catch (Exception e) {
            log.warn("좋아요 수 추출 실패", e);
            return 0L;
        }
    }


    private Long extractCommentCount(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                if (scriptContent.contains("\"engagement-panel-comments-section\"")) {
                    // 정규식으로 댓글 수 추출
                    Pattern pattern = Pattern.compile("\"contextualInfo\":\\{\"runs\":\\[\\{\"text\":\"([^\"]+)\"\\}\\]");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        String commentCountStr = matcher.group(1);
                        return parseFormattedCount(commentCountStr);
                    }
                }
            }
            return 0L;
        } catch (Exception e) {
            log.warn("댓글 수 추출 실패", e);
            return 0L;
        }
    }


    private String extractCategoryId(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"category\"")) {
                    Pattern pattern = Pattern.compile("\"category\":\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return matcher.group(1);
                    }
                }
            }
            return null;
        } catch (Exception e) {
            log.warn("카테고리 ID 추출 실패", e);
            return null;
        }
    }

    private String[] extractTags(Document doc) {
        List<String> tags = new ArrayList<>();

        // script 태그 안에서 shortDescription만 찾기
        Elements scripts = doc.select("script");
        for (Element script : scripts) {
            String scriptContent = script.data();

            // shortDescription 추출
            Pattern descPattern = Pattern.compile("\"shortDescription\":\"([^\"]+)\"");
            Matcher descMatcher = descPattern.matcher(scriptContent);

            if (descMatcher.find()) {
                String shortDescription = descMatcher.group(1);

                // 유니코드 이스케이프 해제 (필요할 때만)
                shortDescription = StringEscapeUtils.unescapeJava(shortDescription);

                // 정규식으로 #태그 추출
                Pattern tagPattern = Pattern.compile("#([\\p{L}\\p{N}_]+)");
                Matcher tagMatcher = tagPattern.matcher(shortDescription);

                while (tagMatcher.find()) {
                    tags.add(tagMatcher.group(1)); // '#' 제외한 태그만 저장
                }
            }
        }

        return tags.toArray(new String[0]);
    }


    private String extractDefaultLanguage(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"defaultLanguage\"")) {
                    Pattern pattern = Pattern.compile("\"defaultLanguage\":\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return matcher.group(1);
                    }
                }
            }
            return "ko";
        } catch (Exception e) {
            log.warn("기본 언어 추출 실패", e);
            return "ko";
        }
    }

    private String extractDefaultAudioLanguage(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"defaultAudioLanguage\"")) {
                    Pattern pattern = Pattern.compile("\"defaultAudioLanguage\":\"([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return matcher.group(1);
                    }
                }
            }
            return "ko";
        } catch (Exception e) {
            log.warn("기본 오디오 언어 추출 실패", e);
            return "ko";
        }
    }

    private Boolean extractMadeForKids(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"isFamilySafe\"")) {
                    Pattern pattern = Pattern.compile("\"isFamilySafe\":(true|false)");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return Boolean.parseBoolean(matcher.group(1));
                    }
                }
            }
            return false;
        } catch (Exception e) {
            log.warn("아동용 콘텐츠 여부 추출 실패", e);
            return false;
        }
    }

    private Long parseFormattedCount(String countStr) {
        try {
            if (countStr == null || countStr.isEmpty()) {
                return 0L;
            }

            String cleanStr = countStr.toLowerCase().replaceAll("[,\\s]", "");

            if (cleanStr.contains("만")) {
                String numberPart = cleanStr.replace("만", "");
                double value = Double.parseDouble(numberPart);
                return (long) (value * 10_000);
            } else if (cleanStr.contains("k")) {
                String numberPart = cleanStr.replace("k", "");
                double value = Double.parseDouble(numberPart);
                return (long) (value * 1_000);
            } else if (cleanStr.contains("m")) {
                String numberPart = cleanStr.replace("m", "");
                double value = Double.parseDouble(numberPart);
                return (long) (value * 1_000_000);
            } else if (cleanStr.contains("b")) {
                String numberPart = cleanStr.replace("b", "");
                double value = Double.parseDouble(numberPart);
                return (long) (value * 1_000_000_000);
            } else {
                return Long.parseLong(cleanStr);
            }
        } catch (Exception e) {
            log.warn("숫자 파싱 실패: {}", countStr, e);
            return 0L;
        }
    }

    private void saveVideoToDatabase(VideoRawData videoData, Integer platformAccountId) {
        try {
            // 기존 콘텐츠가 있는지 확인 (platform_type_id와 external_content_id로)
            List<Content> existingContent = contentRepository
                .findByPlatformTypeIdAndExternalContentId("YOUTUBE", videoData.getVideoId());

            if (!existingContent.isEmpty()) {
                log.debug("콘텐츠가 이미 존재함: {}", videoData.getVideoId());
                return;
            }

            // 태그 배열을 JSON 문자열로 변환
            String tagsJson = null;
            if (videoData.getTags() != null && videoData.getTags().length > 0) {
                StringBuilder sb = new StringBuilder();
                sb.append("[");
                for (int i = 0; i < videoData.getTags().length; i++) {
                    if (i > 0) sb.append(",");
                    sb.append("\"").append(videoData.getTags()[i].replace("\"", "\\\"")).append("\"");
                }
                sb.append("]");
                tagsJson = sb.toString();
            }

            LocalDateTime publishedAt = null;
            if (videoData.getPublishedAt() != null) {
                try {
                    OffsetDateTime odt = OffsetDateTime.parse(
                            videoData.getPublishedAt(),
                            DateTimeFormatter.ISO_OFFSET_DATE_TIME
                    );
                    publishedAt = odt.toLocalDateTime();
                } catch (Exception e) {
                    log.warn("게시일 파싱 실패: {}", videoData.getPublishedAt(), e);
                }
            }

            // 재생시간을 초 단위로 변환
            Integer durationSeconds = null;
            if (videoData.getDuration() != null) {
                try {
                    durationSeconds = parseDurationToSeconds(videoData.getDuration());
                } catch (Exception e) {
                    log.warn("재생시간 초 변환 실패: {}", videoData.getDuration());
                }
            }

            Content content = Content.builder()
                .platformAccountId(platformAccountId)
                .platformTypeId("YOUTUBE")
                .contentTypeId("VIDEO_LONG")  // 긴 동영상으로 고정
                .externalContentId(videoData.getVideoId())
                .title(videoData.getTitle() != null ? videoData.getTitle() : "Unknown Title")
                .description(videoData.getDescription() != null ? videoData.getDescription() : "")
                .durationSeconds(durationSeconds)
                .thumbnailId(null) // 썸네일 ID는 별도 처리 필요
                .contentUrl(videoData.getVideoUrl())
                .publishedAt(publishedAt)
                .tagsJson(tagsJson)
                .totalViews(videoData.getViewCount() != null ? videoData.getViewCount() : 0L)
                .totalLikes(videoData.getLikeCount() != null ? videoData.getLikeCount() : 0L)
                .totalComments(videoData.getCommentCount() != null ? videoData.getCommentCount() : 0L)
                .snapshotDate(LocalDate.now())
                .build();

            contentRepository.save(content);
            log.info("콘텐츠 저장 완료: {} (ID: {})", videoData.getTitle(), content.getId());

        } catch (Exception e) {
            log.error("비디오 저장 실패: {}", videoData.getVideoId(), e);
        }
    }

    public ContentType determineContentType(String duration) {
        if (duration == null) {
            return ContentType.VIDEO_LONG;
        }

        try {
            int totalSeconds = parseDurationToSeconds(duration);
            if (totalSeconds <= SHORT_VIDEO_DURATION_SECONDS) {
                return ContentType.VIDEO_SHORT;
            } else {
                return ContentType.VIDEO_LONG;
            }
        } catch (Exception e) {
            log.warn("재생시간 파싱 실패, 기본값 사용: {}", duration);
            return ContentType.VIDEO_LONG;
        }
    }

    private int parseDurationToSeconds(String duration) {
        // PT15M33S 형태 파싱
        Pattern pattern = Pattern.compile("PT(?:(\\d+)H)?(?:(\\d+)M)?(?:(\\d+)S)?");
        Matcher matcher = pattern.matcher(duration);

        if (matcher.matches()) {
            int hours = matcher.group(1) != null ? Integer.parseInt(matcher.group(1)) : 0;
            int minutes = matcher.group(2) != null ? Integer.parseInt(matcher.group(2)) : 0;
            int seconds = matcher.group(3) != null ? Integer.parseInt(matcher.group(3)) : 0;

            return hours * 3600 + minutes * 60 + seconds;
        }

        throw new IllegalArgumentException("Invalid duration format: " + duration);
    }

    public enum ContentType {
        VIDEO_LONG,   // 긴 동영상 (60초 초과)
        VIDEO_SHORT,  // 숏폼 (60초 이하)
        POST          // 게시물 (이미지/텍스트)
    }
}