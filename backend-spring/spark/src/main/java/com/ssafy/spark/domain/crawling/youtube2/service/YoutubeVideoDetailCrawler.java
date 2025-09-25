package com.ssafy.spark.domain.crawling.youtube2.service;

import com.microsoft.playwright.*;
import com.microsoft.playwright.options.AriaRole;
import com.ssafy.spark.domain.crawling.instagram.dto.ContentRawData;
import com.ssafy.spark.domain.crawling.instagram.entity.Content;
import com.ssafy.spark.domain.crawling.instagram.dto.CommentRawData;
import com.ssafy.spark.domain.crawling.instagram.service.S3Service;
import com.ssafy.spark.domain.crawling.instagram.service.ImageService;
import com.ssafy.spark.domain.crawling.instagram.entity.File;
import com.ssafy.spark.domain.crawling.instagram.entity.PlatformAccount;
import com.ssafy.spark.domain.crawling.instagram.repository.PlatformAccountRepository;
import com.ssafy.spark.domain.crawling.youtube2.repository.YoutubeContentRepository;
import com.ssafy.spark.domain.crawling.youtube2.service.YoutubeContinuationCrawler;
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
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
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
    private final S3Service s3Service;
    private final ImageService imageService;
    private final PlatformAccountRepository platformAccountRepository;
    private final YoutubeContinuationCrawler continuationCrawler;

    private static final int DELAY_BETWEEN_REQUESTS = 500; // 0.5초
    private static final int SHORT_VIDEO_DURATION_SECONDS = 60;


    public List<ContentRawData> crawlVideoDetails(Integer platformAccountId) {
        List<ContentRawData> contentDataList = new ArrayList<>();
        List<String> thumbnailUrls = new ArrayList<>();  // 썸네일 URL 따로 저장
        List<Content> savedContents = new ArrayList<>();

        // 0단계: PlatformAccount 조회 및 비디오 목록 가져오기
        log.info("0단계: PlatformAccount 조회 및 비디오 목록 가져오기");
        PlatformAccount platformAccount = platformAccountRepository.findById(platformAccountId)
            .orElseThrow(() -> new RuntimeException("PlatformAccount not found: " + platformAccountId));

        log.info("PlatformAccount 조회 완료: {} ({})", platformAccount.getAccountNickname(), platformAccount.getAccountUrl());

        // 채널 URL에서 비디오 목록 가져오기
        String channelUrl = platformAccount.getAccountUrl();
        String normalizedUrl = htmlCrawlerService.normalizeChannelUrl(channelUrl);
        List<String> videoIds = continuationCrawler.crawlAllVideos(normalizedUrl, 10); // 기본 10개
        String channelId = htmlCrawlerService.extractChannelIdFromUrl(normalizedUrl);

        if (videoIds.isEmpty()) {
            log.warn("크롤링된 비디오가 없습니다.");
            return contentDataList;
        }

        log.info("YouTube 배치 크롤링 시작: {}개 비디오", videoIds.size());

        // 1단계: 모든 비디오 상세정보 수집
        log.info("1단계: 비디오 메타데이터 수집 시작");
        for (String videoId : videoIds) {
            try {
                // 비디오 상세 데이터와 썸네일 URL 따로 추출
                String videoUrl = "https://www.youtube.com/watch?v=" + videoId;
                CompletableFuture<Document> documentFuture = htmlCrawlerService.fetchVideoPage(videoUrl);
                Document document = documentFuture.get();
//                System.out.println(document.outerHtml());
//                System.exit(0);

                ContentRawData contentData = parseVideoDetail(document, videoId, channelId, videoUrl);
                String thumbnailUrl = extractThumbnailUrl(document);  // 썸네일 URL 별도 추출

                if (contentData != null) {
                    contentDataList.add(contentData);
                    thumbnailUrls.add(thumbnailUrl != null ? thumbnailUrl : "");  // 썸네일 URL 저장
                    log.info("비디오 메타데이터 수집 완료: {} - {}", videoId, contentData.getTitle());
                } else {
                    log.warn("비디오 메타데이터 수집 실패: {}", videoId);
                }

                // 요청 간격 조절
                Thread.sleep(DELAY_BETWEEN_REQUESTS);
//                System.exit(0);


            } catch (Exception e) {
                log.warn("비디오 상세정보 크롤링 실패: {}", videoId, e);
            }
        }

        // 2단계: 썸네일 배치 다운로드 (병렬 처리)
        log.info("2단계: 썸네일 배치 다운로드 시작 - {}개 썸네일", thumbnailUrls.size());
        List<CompletableFuture<File>> thumbnailFutures = new ArrayList<>();

        for (int i = 0; i < contentDataList.size(); i++) {
            ContentRawData contentData = contentDataList.get(i);
            String thumbnailUrl = i < thumbnailUrls.size() ? thumbnailUrls.get(i) : null;

            if (thumbnailUrl != null && !thumbnailUrl.isEmpty()) {
                CompletableFuture<File> future = CompletableFuture.supplyAsync(() -> {
                    try {
                        log.info("썸네일 다운로드 시작: {}", contentData.getExternalContentId());
                        return imageService.downloadAndSaveYoutubeThumbnailImage(
                            thumbnailUrl,
                            channelId,
                            contentData.getExternalContentId()
                        );
                    } catch (Exception e) {
                        log.warn("썸네일 다운로드 실패: {} - {}", contentData.getExternalContentId(), e.getMessage());
                        return null; // 다운로드 실패 시 null 반환
                    }
                });
                thumbnailFutures.add(future);
            } else {
                // 썸네일 URL이 없는 경우 null 처리
                thumbnailFutures.add(CompletableFuture.completedFuture(null));
            }
        }

        // 모든 썸네일 다운로드 완료 대기
        log.info("모든 썸네일 다운로드 완료 대기 중...");
        List<File> thumbnailFiles = thumbnailFutures.stream()
            .map(future -> {
                try {
                    return future.get(); // 대기 후 결과 가져오기
                } catch (Exception e) {
                    log.warn("썸네일 대기 중 오류", e);
                    return null;
                }
            })
            .collect(Collectors.toList());

        log.info("썸네일 배치 다운로드 완료: {}개 성공",
            thumbnailFiles.stream().mapToLong(file -> file != null ? 1 : 0).sum());

        // 3단계: 기존 콘텐츠 배치 조회 (1번째 DB 접근)
        log.info("3단계: 기존 콘텐츠 배치 조회 시작");
        // videoIds는 이미 파라미터로 받음 (중복 계산 방지)
        List<Content> existingContents = contentRepository
            .findByPlatformTypeIdAndExternalContentIdIn("YOUTUBE", videoIds);

        // 빠른 검색을 위한 Map 변환
        Map<String, Content> existingContentMap = existingContents.stream()
            .collect(Collectors.toMap(Content::getExternalContentId, content -> content));

        log.info("기존 콘텐츠 조회 완료: 전체 {}개 중 {}개 기존 콘텐츠 발견",
            contentDataList.size(), existingContents.size());

        // 4단계: Content 엔티티 배치 생성/업데이트 (메모리에서 처리)
        log.info("4단계: Content 엔티티 배치 처리 시작 (메모리에서)");
        List<Content> contentEntities = new ArrayList<>();

        for (int i = 0; i < contentDataList.size(); i++) {
            ContentRawData contentData = contentDataList.get(i);
            File thumbnailFile = i < thumbnailFiles.size() ? thumbnailFiles.get(i) : null;

            try {
                // 메모리에서 기존 콘텐츠 확인 (DB 접근 없음)
                Content existingContent = existingContentMap.get(contentData.getExternalContentId());
                Content contentEntity = buildContentEntityInMemory(contentData, platformAccountId, thumbnailFile, channelId, existingContent);

                if (contentEntity != null) {
                    contentEntities.add(contentEntity);
                }
            } catch (Exception e) {
                log.error("Content 엔티티 생성 실패: {}", contentData.getExternalContentId(), e);
            }
        }

        // 5단계: MySQL 배치 저장 (2번째 및 마지막 DB 접근)
        if (!contentEntities.isEmpty()) {
            try {
                log.info("5단계: MySQL 배치 저장 시작 - {}개 엔티티", contentEntities.size());
                List<Content> batchSavedContents = contentRepository.saveAll(contentEntities);
                savedContents.addAll(batchSavedContents);

                long newCount = batchSavedContents.stream().filter(c -> c.getCreatedAt().equals(c.getUpdatedAt())).count();
                long updateCount = batchSavedContents.size() - newCount;

                log.info("🎉 MySQL 배치 저장 완료: 새로운 콘텐츠 {}개, 업데이트 {}개 (2번의 DB 접궼)",
                    newCount, updateCount);
            } catch (Exception e) {
                log.error("MySQL 배치 저장 실패 - 개별 저장으로 대체", e);

                // 배치 실패 시 개별 저장으로 대체 처리
                for (int i = 0; i < contentDataList.size(); i++) {
                    ContentRawData contentData = contentDataList.get(i);
                    String thumbnailUrl = i < thumbnailUrls.size() ? thumbnailUrls.get(i) : null;
                    try {
                        Content savedContent = saveContentToDatabase(contentData, platformAccountId, thumbnailUrl, channelId);
                        if (savedContent != null) {
                            savedContents.add(savedContent);
                        }
                    } catch (Exception individualError) {
                        log.error("개별 저장도 실패: {}", contentData.getExternalContentId(), individualError);
                    }
                }
            }
        }

        // 6단계: 콘텐츠 데이터 S3 업로드
//        log.info("6단계: 콘텐츠 데이터 S3 업로드 시작 - {}개 콘텐츠", savedContents.size());
//        for (int i = 0; i < savedContents.size() && i < contentDataList.size(); i++) {
//            try {
//                Content savedContent = savedContents.get(i);
//                ContentRawData rawData = contentDataList.get(i);
//                uploadContentDataToS3(rawData, savedContent);
//            } catch (Exception e) {
//                log.error("콘텐츠 S3 업로드 실패: Content ID={}",
//                    i < savedContents.size() ? savedContents.get(i).getId() : "unknown", e);
//            }
//        }
//        log.info("콘텐츠 데이터 S3 업로드 완료");

//         7단계: 각 콘텐츠의 댓글 수집 및 S3 저장
        log.info("7단계: 댓글 수집 및 S3 저장 시작 - {}개 콘텐츠", savedContents.size());
        for (Content savedContent : savedContents) {
            try {
                collectAndSaveComments(savedContent.getExternalContentId(), channelId, savedContent);
                log.info("댓글 수집 완료: Content ID {}", savedContent.getId());

                // 댓글 수집 간격 조절 (YouTube API 제한 고려)
                Thread.sleep(500); // 0.5초 대기

            } catch (Exception e) {
                log.error("댓글 수집 실패: Content ID {}", savedContent.getId(), e);
            }
        }

        log.info("YouTube 배치 크롤링 완료: 수집 {}개, 저장 {}개", contentDataList.size(), savedContents.size());
        return contentDataList;
    }

    private ContentRawData crawlSingleVideoDetail(String videoId, String channelId) {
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

    public ContentRawData parseVideoDetail(Document doc, String videoId, String channelId, String videoUrl) {
        try {
            // YouTube 데이터 추출
            String title = extractTitle(doc);
            String description = extractDescription(doc);
            String duration = extractDuration(doc);
            String publishedAt = extractPublishedAt(doc);
            Long viewCount = extractViewCount(doc);
            Long likeCount = extractLikeCount(doc);
            Long commentCount = extractCommentCount(doc);
            String[] tagsArray = extractTags(doc);
            String thumbnailUrl = extractThumbnailUrl(doc);

            // 재생시간을 초로 변환
            Integer durationSeconds = null;
            if (duration != null) {
                try {
                    durationSeconds = parseDurationToSeconds(duration);
                } catch (Exception e) {
                    log.warn("재생시간 초 변환 실패: {}", duration);
                }
            }

            // 태그 배열을 리스트로 변환
            List<String> tagsList = new ArrayList<>();
            if (tagsArray != null) {
                for (String tag : tagsArray) {
                    tagsList.add(tag);
                }
            }

            // 썸네일 정보 생성 (실제 다운로드는 Content 저장 후 처리)
            ContentRawData.ThumbnailInfo thumbnailInfo = null;
            if (thumbnailUrl != null && !thumbnailUrl.isEmpty()) {
                thumbnailInfo = ContentRawData.ThumbnailInfo.builder()
                        .accessKey("raw_data/youtube/content_thumbnail_images/" + videoId + "/thumbnail.jpg")
                        .contentType("image/jpeg")
                        .build();
            }

            // 채널명 추출
            String channelName = extractChannelName(doc);
            if (channelName == null || channelName.isEmpty()) {
                channelName = channelId; // fallback
            }

            return ContentRawData.builder()
                    .accountNickname(channelName)  // 채널명을 nickname으로 사용
                    .externalContentId(videoId)
                    .platformType("YOUTUBE")
                    .contentType("VIDEO_LONG")  // 긴 비디오 고정
                    .title(title != null ? title : "Unknown Title")
                    .description(description != null ? description : "")
                    .durationSeconds(durationSeconds)
                    .contentUrl(videoUrl)
                    .publishedAt(publishedAt)
                    .tags(tagsList)
                    .viewsCount(viewCount != null ? viewCount : 0L)
                    .likesCount(likeCount != null ? likeCount : 0L)
                    .commentsCount(commentCount != null ? commentCount : 0L)
                    .thumbnailInfo(thumbnailInfo)
                    .build();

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

    /**
     * 모든 댓글을 가져오는 메서드 (continuation 토큰 반복 사용)
     */
    public CommentRawData fetchAllComments(
            Integer contentId,
            Integer platformAccountId,
            String videoUrl,
            String initialContinuation,
            String apiKey
    ) {
        List<CommentRawData.CommentItem> allComments = new ArrayList<>();
        String continuation = initialContinuation;

        HttpClient client = HttpClient.newHttpClient();
        ObjectMapper mapper = new ObjectMapper();

        int pageCount = 0;

        while (continuation != null) {
            try {
                pageCount++;
                log.info("댓글 페이지 {}개 수집 중... (현재 댓글 {}개)", pageCount, allComments.size());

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

                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(payload))
                        .build();

                HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
                System.out.println(response.body());
                System.exit(0);
                JsonNode root = mapper.readTree(response.body());

                // 댓글 파싱
                int commentsInThisPage = 0;
                for (JsonNode payloadNode : root.findValues("commentEntityPayload")) {
                    try {
                        JsonNode props = payloadNode.path("properties");
                        JsonNode author = payloadNode.path("author");
                        JsonNode toolbar = payloadNode.path("toolbar");

                        String commentId = null;
                        JsonNode entityKey = payloadNode.path("entityKey");
                        if (!entityKey.isMissingNode()) {
                            commentId = entityKey.asText();
                        }

                        String text = props.path("content").path("content").asText();
                        String nickname = author.path("displayName").asText();
                        String publishedAt = props.path("publishedTime").asText();

                        // 좋아요 수
                        Integer likes = 0;
                        String likeCountStr = toolbar.path("likeCountLiked").asText();
                        if (!likeCountStr.isEmpty()) {
                            try {
                                Long likeCountLong = parseFormattedCount(likeCountStr);
                                likes = likeCountLong.intValue();
                            } catch (Exception e) {
                                log.warn("댓글 좋아요 수 파싱 실패: {}", likeCountStr);
                            }
                        }

                        if (!text.isEmpty() && !nickname.isEmpty()) {
                            allComments.add(CommentRawData.CommentItem.builder()
                                    .accountNickname(nickname)
                                    .externalCommentId(commentId)
                                    .text(text)
                                    .likesCount(likes)
                                    .publishedAt(publishedAt)
                                    .build());
                            commentsInThisPage++;
                        }
                    } catch (Exception e) {
                        log.warn("개별 댓글 파싱 실패", e);
                    }
                }

                log.info("댓글 페이지 {} 완료: {}개 댓글 추가", pageCount, commentsInThisPage);

                // 다음 continuation 추출
                JsonNode contNode = root.findValue("nextContinuationData");
                if (contNode != null && contNode.has("continuation")) {
                    continuation = contNode.get("continuation").asText();
                    Thread.sleep(500); // YouTube API 제한 방지를 위한 대기
                } else {
                    log.info("댓글 끝에 도달. 전체 {}개 댓글 수집 완료", allComments.size());
                    continuation = null; // 더 이상 댓글 없음
                }

            } catch (Exception e) {
                log.error("댓글 페이지 {} 수집 실패", pageCount, e);
                break;
            }
        }

        return CommentRawData.builder()
                .contentId(contentId)
                .platformAccountId(platformAccountId)
                .contentUrl(videoUrl)
                .commentsCount(allComments.size())
                .comments(allComments)
                .crawledAt(Instant.now().toString())
                .build();
    }

    /**
     * 기존 20개 댓글만 가져오는 메서드 (비활성화)
     */
    private List<CommentRawData.CommentItem> fetchFirstComments(String continuation, String apiKey, String videoId, String channelId) {
        List<CommentRawData.CommentItem> commentItems = new ArrayList<>();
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

            // 새로운 구조: entityKey 기반으로 CommentItem 생성
            for (JsonNode payloadNode : root.findValues("commentEntityPayload")) {
                try {
                    JsonNode props = payloadNode.path("properties");
                    JsonNode author = payloadNode.path("author");
                    JsonNode toolbar = payloadNode.path("toolbar");

                    String text = props.path("content").path("content").asText();
                    String authorDisplayName = author.path("displayName").asText();
                    String publishedAt = props.path("publishedTime").asText();

                    // 댓글 ID 추출 (entity key에서)
                    String commentId = null;
                    JsonNode entityKey = payloadNode.path("entityKey");
                    if (!entityKey.isMissingNode()) {
                        commentId = entityKey.asText();
                    }

                    // 좋아요 수
                    Integer likesCount = 0;
                    String likeCountStr = toolbar.path("likeCountLiked").asText();
                    if (!likeCountStr.isEmpty()) {
                        try {
                            Long likeCountLong = parseFormattedCount(likeCountStr);
                            likesCount = likeCountLong.intValue();
                        } catch (Exception e) {
                            log.warn("좋아요 수 파싱 실패: {}", likeCountStr);
                        }
                    }

                    if (!text.isEmpty() && !authorDisplayName.isEmpty()) {
                        CommentRawData.CommentItem commentItem = CommentRawData.CommentItem.builder()
                                .accountNickname(authorDisplayName)
                                .externalCommentId(commentId)
                                .text(text)
                                .likesCount(likesCount)
                                .publishedAt(publishedAt)
                                .build();

                        commentItems.add(commentItem);
                    }

                    if (commentItems.size() >= 20) break;
                } catch (Exception e) {
                    log.warn("개별 댓글 파싱 실패", e);
                }
            }

        } catch (Exception e) {
            log.error("댓글 가져오기 실패", e);
        }
        return commentItems;
    }

    private void saveCommentsToS3(List<CommentRawData.CommentItem> commentItems, Content content) {
        try {
            if (commentItems.isEmpty()) {
                log.info("유효한 댓글이 없어 S3에 저장하지 않습니다 - Content ID: {}", content.getId());
                return;
            }

            String crawledAtTime = Instant.now().toString();

            CommentRawData commentRawData = CommentRawData.builder()
                    .contentId(content.getId())
                    .platformAccountId(content.getPlatformAccountId())
                    .contentUrl(content.getContentUrl())
                    .commentsCount(commentItems.size())
                    .comments(commentItems)
                    .crawledAt(crawledAtTime)
                    .build();

            ObjectMapper mapper = new ObjectMapper();
            String jsonData = mapper.writerWithDefaultPrettyPrinter()
                    .writeValueAsString(commentRawData);

            LocalDate now = LocalDate.now();
            String s3Key = String.format("raw_data/youtube/comment/%d/%02d/%02d/content_%d_%d.json",
                    now.getYear(),
                    now.getMonthValue(),
                    now.getDayOfMonth(),
                    content.getId(),
                    System.currentTimeMillis());

            s3Service.uploadContentData(jsonData, s3Key);
            log.info("YouTube 댓글 데이터 S3 저장 완료 - Content ID: {}, 댓글 수: {}, S3 Key: {}",
                    content.getId(), commentItems.size(), s3Key);

        } catch (Exception e) {
            log.error("YouTube 댓글 S3 저장 실패 - Content ID: {}", content.getId(), e);
        }
    }

    /**
     * 메모리에서 Content 엔티티 생성/업데이트 (DB 접근 없음)
     */
    private Content buildContentEntityInMemory(ContentRawData contentData, Integer platformAccountId,
                                             File thumbnailFile, String channelId, Content existingContent) {
        try {
            Content content;
            boolean isUpdate = false;

            if (existingContent != null) {
                // 기존 콘텐츠 업데이트
                content = existingContent;
                isUpdate = true;
                log.debug("기존 콘텐츠 업데이트: {} (ID: {})", contentData.getExternalContentId(), content.getId());
            } else {
                // 새 콘텐츠 생성
                content = Content.builder()
                    .platformAccountId(platformAccountId)
                    .platformTypeId("YOUTUBE")
                    .contentTypeId("VIDEO_LONG")
                    .externalContentId(contentData.getExternalContentId())
                    .contentUrl("https://www.youtube.com/watch?v=" + contentData.getExternalContentId())
                    .snapshotDate(LocalDate.now())
                    .createdAt(LocalDateTime.now())
                    .build();
                log.debug("새 콘텐츠 생성: {}", contentData.getExternalContentId());
            }

            // 공통 업데이트 필드 (최신 데이터로 갱신)
            content.setTitle(contentData.getTitle());
            content.setDescription(contentData.getDescription());
            content.setDurationSeconds(contentData.getDurationSeconds());
            content.setTotalViews(contentData.getViewsCount());
            content.setTotalLikes(contentData.getLikesCount());
            content.setTotalComments(contentData.getCommentsCount());
            content.setUpdatedAt(LocalDateTime.now());

            // 썸네일 ID 업데이트 (새 썸네일이 있는 경우)
            if (thumbnailFile != null) {
                content.setThumbnailId(thumbnailFile.getId());
            }

            // 게시일 파싱
            if (contentData.getPublishedAt() != null) {
                try {
                    OffsetDateTime odt = OffsetDateTime.parse(
                            contentData.getPublishedAt(),
                            DateTimeFormatter.ISO_OFFSET_DATE_TIME
                    );
                    content.setPublishedAt(odt.toLocalDateTime());
                } catch (Exception e) {
                    log.warn("게시일 파싱 실패: {}", contentData.getPublishedAt(), e);
                }
            }

            // 태그 JSON 업데이트
            if (contentData.getTags() != null && !contentData.getTags().isEmpty()) {
                StringBuilder sb = new StringBuilder();
                sb.append("[");
                for (int i = 0; i < contentData.getTags().size(); i++) {
                    if (i > 0) sb.append(",");
                    sb.append("\"").append(contentData.getTags().get(i).replace("\"", "\\\"")).append("\"");
                }
                sb.append("]");
                content.setTagsJson(sb.toString());
            }

            log.debug("{} 콘텐츠 엔티티 준비 완료: {} (Views: {}, Likes: {})",
                isUpdate ? "업데이트" : "생성",
                contentData.getExternalContentId(),
                contentData.getViewsCount(),
                contentData.getLikesCount());

            return content;

        } catch (Exception e) {
            log.error("Content 엔티티 메모리 처리 실패: {}", contentData.getExternalContentId(), e);
            return null;
        }
    }

    /**
     * 콘텐츠 데이터를 S3에 업로드
     */
    private void uploadContentDataToS3(ContentRawData rawData, Content savedContent) {
        try {
            ObjectMapper objectMapper = new ObjectMapper();
            String jsonData = objectMapper.writerWithDefaultPrettyPrinter()
                .writeValueAsString(rawData);

            LocalDate now = LocalDate.now();
            String s3Key = String.format("raw_data/youtube/content/%d/%02d/%02d/%s_%d.json",
                now.getYear(),
                now.getMonthValue(),
                now.getDayOfMonth(),
                savedContent.getExternalContentId(),
                System.currentTimeMillis());

            s3Service.uploadContentData(jsonData, s3Key);

        } catch (Exception e) {
            log.error("콘텐츠 S3 저장 중 오류: Content ID={}", savedContent.getId(), e);
        }
    }

    /**
     * YouTube 콘텐츠 데이터를 S3에 업로드 (Instagram 패턴과 동일)
     */
    private void saveContentToS3(ContentRawData contentData, Content savedContent, String thumbnailUrl) {
        try {
            // DB에서 저장된 데이터와 크롤링 원본 데이터 조합
            ContentRawData.ThumbnailInfo thumbnailInfo = null;
            if (thumbnailUrl != null && !thumbnailUrl.isEmpty()) {
                thumbnailInfo = ContentRawData.ThumbnailInfo.builder()
                    .accessKey("raw_data/youtube/content_thumbnail_images/" + savedContent.getExternalContentId() + "/thumbnail.jpg")
                    .contentType("image/jpeg")
                    .build();
            }

            // S3에 저장할 콘텐츠 데이터 재구성 (DB 저장된 최신 값 반영)
            ContentRawData s3ContentData = ContentRawData.builder()
                .accountNickname(contentData.getAccountNickname())
                .platformType("YOUTUBE")
                .externalContentId(savedContent.getExternalContentId())
                .contentType(savedContent.getContentTypeId())
                .title(savedContent.getTitle())
                .description(savedContent.getDescription())
                .durationSeconds(savedContent.getDurationSeconds())
                .contentUrl(savedContent.getContentUrl())
                .publishedAt(contentData.getPublishedAt())  // 크롤링 원본 포맷 유지
                .tags(contentData.getTags())  // 크롤링 원본 태그
                .viewsCount(savedContent.getTotalViews())  // DB 저장된 최신 값
                .likesCount(savedContent.getTotalLikes())
                .commentsCount(savedContent.getTotalComments())
                .thumbnailInfo(thumbnailInfo)
                .build();

            ObjectMapper mapper = new ObjectMapper();
            String jsonData = mapper.writerWithDefaultPrettyPrinter()
                .writeValueAsString(s3ContentData);

            LocalDate now = LocalDate.now();
            String s3Key = String.format("raw_data/youtube/content/%d/%02d/%02d/%s_%d.json",
                now.getYear(),
                now.getMonthValue(),
                now.getDayOfMonth(),
                savedContent.getExternalContentId(),
                System.currentTimeMillis());

            s3Service.uploadContentData(jsonData, s3Key);
            log.info("YouTube 콘텐츠 데이터 S3 저장 완료 - Content ID: {}, S3 Key: {}",
                savedContent.getId(), s3Key);

        } catch (Exception e) {
            log.error("콘텐츠 S3 저장 중 오류: ", e);
        }
    }

    private String extractChannelName(Document doc) {
        try {
            // 메타태그에서 채널명 추출 (비디오 페이지에서는 작성자 정보로 찾아야 함)
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                // 채널명을 찾는 다양한 패턴
                Pattern[] patterns = {
                    Pattern.compile("\"channelName\":\"([^\"]+)\""),
                    Pattern.compile("\"author\":\"([^\"]+)\""),
                    Pattern.compile("\"uploader\":\\{[^}]*\"name\":\"([^\"]+)\""),
                    Pattern.compile("\"ownerChannelName\":\"([^\"]+)\"")
                };

                for (Pattern pattern : patterns) {
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        String channelName = matcher.group(1);
                        if (!channelName.isEmpty()) {
                            log.debug("채널명 추출 성공: {}", channelName);
                            return channelName;
                        }
                    }
                }
            }

            return null;
        } catch (Exception e) {
            log.warn("채널명 추출 실패", e);
            return null;
        }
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

    public String extractThumbnailUrl(Document doc) {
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

                // accessibilityText에서 정확한 좋아요 수 추출 ("310명", "1,110명" 등)
                if (scriptContent.contains("accessibilityText")) {
                    // 한국어: "나 외에 사용자 310명이 이 동영상을 좋아함"
                    Pattern koreanPattern = Pattern.compile("\"accessibilityText\":\"[^\"]*사용자 ([0-9,]+)명이[^\"]*좋아함\"");
                    Matcher koreanMatcher = koreanPattern.matcher(scriptContent);
                    if (koreanMatcher.find()) {
                        String likeCountStr = koreanMatcher.group(1).replace(",", ""); // 쉐표 제거
                        try {
                            Long count = Long.parseLong(likeCountStr);
                            log.info("좋아요 수 accessibilityText(한국어)로 추출: {}", count);
                            return count;
                        } catch (NumberFormatException e) {
                            log.warn("좋아요 수 한국어 파싱 실패: {}", likeCountStr);
                        }
                    }

                    // 영어: "310 people like this video"
                    Pattern englishPattern = Pattern.compile("\"accessibilityText\":\"([0-9,]+) people like this\"");
                    Matcher englishMatcher = englishPattern.matcher(scriptContent);
                    if (englishMatcher.find()) {
                        String likeCountStr = englishMatcher.group(1).replace(",", ""); // 쉐표 제거
                        try {
                            Long count = Long.parseLong(likeCountStr);
                            log.info("좋아요 수 accessibilityText(영어)로 추출: {}", count);
                            return count;
                        } catch (NumberFormatException e) {
                            log.warn("좋아요 수 영어 파싱 실패: {}", likeCountStr);
                        }
                    }
                }

                // 대체 방법: title 값 추출 (순수 숫자만)
                if (scriptContent.contains("\"toggledButtonViewModel\"")) {
                    Pattern pattern = Pattern.compile("\"toggledButtonViewModel\".*?\"title\":\"(\\d+)\"", Pattern.DOTALL);
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        String likeCountStr = matcher.group(1);
                        try {
                            Long count = Long.parseLong(likeCountStr);
                            log.info("좋아요 수 title로 추출(대체): {}", count);
                            return count;
                        } catch (NumberFormatException e) {
                            log.warn("좋아요 수 title 파싱 실패: {}", likeCountStr);
                        }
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

    public void collectAndSaveComments(String videoId, String channelId, Content savedContent) {
        try {
            String videoUrl = "https://www.youtube.com/watch?v=" + videoId;
            CompletableFuture<Document> documentFuture = htmlCrawlerService.fetchVideoPage(videoUrl);
            Document document = documentFuture.get();

            // 댓글 20개 가져오기
            String continuation = extractCommentContinuationToken(document);
            log.info("댓글 continuation token: {}", continuation);

            if (continuation != null) {
                String apiKey = extractApiKey(document);
                log.info("INNERTUBE_API_KEY: {}", apiKey);

                CommentRawData commentRawData = fetchAllComments(
                    savedContent.getId(),
                    savedContent.getPlatformAccountId(),
                    videoUrl,
                    continuation,
                    apiKey
                );

                log.info("댓글 {}개 수집 완료", commentRawData.getCommentsCount());

                if (commentRawData.getCommentsCount() > 0) {
                    saveCommentsToS3(commentRawData.getComments(), savedContent);
                }
            }

        } catch (Exception e) {
            log.error("댓글 수집 실패: videoId={}", videoId, e);
        }
    }

    private Content saveContentToDatabase(ContentRawData contentData, Integer platformAccountId, String thumbnailUrl, String channelId) {
        try {
            // 기존 콘텐츠가 있는지 확인 (platform_type_id와 external_content_id로)
            List<Content> existingContent = contentRepository
                .findByPlatformTypeIdAndExternalContentId("YOUTUBE", contentData.getExternalContentId());

            if (!existingContent.isEmpty()) {
                log.debug("콘텐츠가 이미 존재함: {}", contentData.getExternalContentId());
                return existingContent.get(0); // 기존 콘텐츠 반환
            }

            // 태그 리스트를 JSON 문자열로 변환
            String tagsJson = null;
            if (contentData.getTags() != null && !contentData.getTags().isEmpty()) {
                StringBuilder sb = new StringBuilder();
                sb.append("[");
                for (int i = 0; i < contentData.getTags().size(); i++) {
                    if (i > 0) sb.append(",");
                    sb.append("\"").append(contentData.getTags().get(i).replace("\"", "\\\"")).append("\"");
                }
                sb.append("]");
                tagsJson = sb.toString();
            }

            LocalDateTime publishedAt = null;
            if (contentData.getPublishedAt() != null) {
                try {
                    OffsetDateTime odt = OffsetDateTime.parse(
                            contentData.getPublishedAt(),
                            DateTimeFormatter.ISO_OFFSET_DATE_TIME
                    );
                    publishedAt = odt.toLocalDateTime();
                } catch (Exception e) {
                    log.warn("게시일 파싱 실패: {}", contentData.getPublishedAt(), e);
                }
            }

            // 썸네일 다운로드 및 저장 (Instagram 방식과 동일)
            File thumbnailFile = null;
            if (thumbnailUrl != null && !thumbnailUrl.isEmpty()) {
                try {
                    // thumbnailFile = imageService.downloadAndSaveYoutubeThumbnailImage(
                    //     thumbnailUrl,
                    //     channelId,  // 고유 식별자로 channelId 사용
                    //     contentData.getExternalContentId()
                    // );
                    thumbnailFile = imageService.downloadAndSaveYoutubeThumbnailImage(
                        thumbnailUrl,
                        channelId,  // 채널 ID 사용 (고유 식별자)
                        contentData.getExternalContentId()
                    );
                    log.info("YouTube 썸네일 다운로드 완료: {}", contentData.getExternalContentId());
                } catch (Exception e) {
                    log.warn("YouTube 썸네일 다운로드 실패: {}", contentData.getExternalContentId(), e);
                }
            }

            Content content = Content.builder()
                .platformAccountId(platformAccountId)
                .platformTypeId("YOUTUBE")
                .contentTypeId(contentData.getContentType())
                .externalContentId(contentData.getExternalContentId())
                .title(contentData.getTitle())
                .description(contentData.getDescription())
                .durationSeconds(contentData.getDurationSeconds())
                .thumbnailId(thumbnailFile != null ? thumbnailFile.getId() : null)
                .contentUrl(contentData.getContentUrl())
                .publishedAt(publishedAt)
                .tagsJson(tagsJson)
                .totalViews(contentData.getViewsCount())
                .totalLikes(contentData.getLikesCount())
                .totalComments(contentData.getCommentsCount())
                .snapshotDate(LocalDate.now())
                .build();

            Content savedContent = contentRepository.save(content);
            log.info("콘텐츠 저장 완료: {} (ID: {})", contentData.getTitle(), savedContent.getId());

            return savedContent; // 저장된 Content 반환

        } catch (Exception e) {
            log.error("콘텐츠 저장 실패: {}", contentData.getExternalContentId(), e);
            return null;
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