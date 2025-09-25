package com.ssafy.spark.domain.crawling.youtube2.service;

import com.ssafy.spark.domain.crawling.instagram.dto.ContentRawData;
import com.ssafy.spark.domain.crawling.instagram.entity.Content;
import com.ssafy.spark.domain.crawling.instagram.entity.PlatformAccount;
import com.ssafy.spark.domain.crawling.instagram.repository.PlatformAccountRepository;
import com.ssafy.spark.domain.crawling.instagram.service.S3Service;
import com.ssafy.spark.domain.crawling.youtube2.repository.YoutubeContentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;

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

@Slf4j
@Service
@RequiredArgsConstructor
public class YoutubeShortsDetailCrawler {

    private final YoutubeHtmlCrawlerService htmlCrawlerService;
    private final YoutubeContentRepository contentRepository;
    private final S3Service s3Service;
    private final PlatformAccountRepository platformAccountRepository;
    private final YoutubeVideoDetailCrawler videoDetailCrawler; // 기존 메서드 재사용용

    private static final int DELAY_BETWEEN_REQUESTS = 500; // 0.5초

    /**
     * YouTube Shorts 크롤링 메서드
     */
    public List<ContentRawData> crawlShortsDetails(Integer platformAccountId) {
        List<ContentRawData> contentDataList = new ArrayList<>();
        List<String> thumbnailUrls = new ArrayList<>();
        List<Content> savedContents = new ArrayList<>();

        try {
            log.info("YouTube Shorts 크롤링 시작: platformAccountId: {}", platformAccountId);

            // 0단계: PlatformAccount 조회
            PlatformAccount platformAccount = platformAccountRepository.findById(platformAccountId)
                .orElseThrow(() -> new RuntimeException("PlatformAccount not found: " + platformAccountId));

            String accountUrl = platformAccount.getAccountUrl();
            String shortsUrl = accountUrl + "/shorts";

            log.info("Shorts URL: {}", shortsUrl);

            // 1단계: 채널 홈페이지에서 Shorts 탭 확인
            CompletableFuture<Document> homePageFuture = htmlCrawlerService.fetchChannelPage(accountUrl);
            Document homeDoc = homePageFuture.get();
            if (homeDoc == null) {
                log.warn("채널 홈페이지 로드 실패");
                return contentDataList;
            }

            // Shorts 탭이 있는지 확인
            boolean hasShortsTab = checkShortsTabExists(homeDoc);
            if (!hasShortsTab) {
                log.info("채널에 Shorts 탭이 없습니다: {}", accountUrl);
                return contentDataList;
            }

            log.info("채널에 Shorts 탭이 존재합니다. Shorts 페이지로 이동합니다.");

            // 2단계: Shorts 페이지 크롤링
            CompletableFuture<Document> shortsPageFuture = htmlCrawlerService.fetchChannelPage(shortsUrl);
            Document shortsDoc = shortsPageFuture.get();
            if (shortsDoc == null) {
                log.warn("Shorts 페이지 로드 실패, 홈페이지에서 Shorts 추출 시도");
                shortsDoc = homeDoc; // 홈페이지에서 Shorts 찾기
            }

            // 3단계: Shorts 비디오 ID 추출
            List<String> shortsVideoIds = extractShortsVideoIds(shortsDoc);
            log.info("추출된 Shorts 개수: {}", shortsVideoIds.size());

            if (shortsVideoIds.isEmpty()) {
                log.warn("Shorts 비디오를 찾을 수 없습니다.");
                return contentDataList;
            }

            String channelId = platformAccount.getExternalAccountId();

            // 3단계: 각 Shorts 비디오 상세 정보 크롤링
            log.info("3단계: Shorts 메타데이터 수집 시작");
            for (String videoId : shortsVideoIds) {
                try {
                    String videoUrl = "https://www.youtube.com/watch?v=" + videoId;
                    CompletableFuture<Document> videoPageFuture = htmlCrawlerService.fetchVideoPage(videoUrl);
                    Document document = videoPageFuture.get();

                    // 기존 parseVideoDetail 메서드 재사용
                    ContentRawData contentData = videoDetailCrawler.parseVideoDetail(document, videoId, channelId, videoUrl);
                    String thumbnailUrl = videoDetailCrawler.extractThumbnailUrl(document);

                    if (contentData != null) {
                        contentDataList.add(contentData);
                        thumbnailUrls.add(thumbnailUrl != null ? thumbnailUrl : "");
                        log.info("Shorts 메타데이터 수집 완료: {} - {} ({}초)", videoId, contentData.getTitle(), contentData.getDurationSeconds());
                    }

                    Thread.sleep(DELAY_BETWEEN_REQUESTS);

                } catch (Exception e) {
                    log.error("Shorts 비디오 크롤링 실패: videoId={}", videoId, e);
                }
            }

            if (contentDataList.isEmpty()) {
                log.warn("크롤링된 Shorts가 없습니다.");
                return contentDataList;
            }

            // 4단계: 기존 콘텐츠 배치 조회
            List<String> videoIds = contentDataList.stream()
                .map(ContentRawData::getExternalContentId)
                .collect(Collectors.toList());

            List<Content> existingContents = contentRepository
                .findByPlatformTypeIdAndExternalContentIdIn("YOUTUBE", videoIds);

            Map<String, Content> existingContentMap = existingContents.stream()
                .collect(Collectors.toMap(Content::getExternalContentId, content -> content));

            log.info("기존 콘텐츠 조회 완료: 전체 {}개 중 {}개 기존 콘텐츠 발견",
                contentDataList.size(), existingContents.size());

            // 5단계: Content 엔티티 배치 생성/업데이트 (VIDEO_SHORT 타입으로 설정)
            log.info("5단계: Shorts Content 엔티티 배치 처리 시작");
            List<Content> contentEntities = new ArrayList<>();

            for (int i = 0; i < contentDataList.size(); i++) {
                ContentRawData contentData = contentDataList.get(i);
                String thumbnailUrl = i < thumbnailUrls.size() ? thumbnailUrls.get(i) : null;

                try {
                    // Shorts는 VIDEO_SHORT 타입으로 설정
                    Content content = buildShortsContentEntityInMemory(contentData, platformAccountId,
                        thumbnailUrl, channelId, existingContentMap.get(contentData.getExternalContentId()));

                    if (content != null) {
                        contentEntities.add(content);
                    }
                } catch (Exception e) {
                    log.error("Shorts Content 엔티티 생성 실패: {}", contentData.getExternalContentId(), e);
                }
            }

            // 6단계: MySQL 배치 저장
            if (!contentEntities.isEmpty()) {
                try {
                    log.info("6단계: Shorts MySQL 배치 저장 시작 - {}개 엔티티", contentEntities.size());
                    List<Content> batchSavedContents = contentRepository.saveAll(contentEntities);
                    savedContents.addAll(batchSavedContents);

                    long newCount = batchSavedContents.stream().filter(c -> c.getCreatedAt().equals(c.getUpdatedAt())).count();
                    long updateCount = batchSavedContents.size() - newCount;

                    log.info("🎉 Shorts MySQL 배치 저장 완료: 새로운 콘텐츠 {}개, 업데이트 {}개",
                        newCount, updateCount);
                } catch (Exception e) {
                    log.error("Shorts MySQL 배치 저장 실패", e);
                }
            }

            // 7단계: 댓글 수집 및 S3 저장 (기존 메서드 재사용)
            log.info("7단계: Shorts 댓글 수집 및 S3 저장 시작 - {}개 콘텐츠", savedContents.size());
            for (Content savedContent : savedContents) {
                try {
                    videoDetailCrawler.collectAndSaveComments(savedContent.getExternalContentId(), channelId, savedContent);
                    log.info("Shorts 댓글 수집 완료: Content ID {}", savedContent.getId());

                    Thread.sleep(DELAY_BETWEEN_REQUESTS);
                } catch (Exception e) {
                    log.error("Shorts 댓글 수집 실패: Content ID {}", savedContent.getId(), e);
                }
            }

            log.info("YouTube Shorts 크롤링 완료: {} 개", contentDataList.size());
            return contentDataList;

        } catch (Exception e) {
            log.error("YouTube Shorts 크롤링 실패", e);
            throw new RuntimeException("Shorts 크롤링 중 오류 발생", e);
        }
    }

    /**
     * Shorts 페이지에서 비디오 ID 추출
     */
    private List<String> extractShortsVideoIds(Document doc) {
        List<String> videoIds = new ArrayList<>();

        try {
            // Shorts 페이지의 스크립트에서 비디오 ID 찾기
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                // Shorts 비디오 ID 패턴 찾기
                Pattern pattern = Pattern.compile("\"videoId\":\"([a-zA-Z0-9_-]{11})\"");
                Matcher matcher = pattern.matcher(scriptContent);

                while (matcher.find()) {
                    String videoId = matcher.group(1);
                    if (!videoIds.contains(videoId)) {
                        videoIds.add(videoId);
                    }
                }

                // 다른 패턴도 시도
                Pattern pattern2 = Pattern.compile("/watch\\?v=([a-zA-Z0-9_-]{11})");
                Matcher matcher2 = pattern2.matcher(scriptContent);

                while (matcher2.find()) {
                    String videoId = matcher2.group(1);
                    if (!videoIds.contains(videoId)) {
                        videoIds.add(videoId);
                    }
                }
            }

            // HTML 링크에서도 추출 시도
            Elements links = doc.select("a[href*='/watch?v=']");
            for (Element link : links) {
                String href = link.attr("href");
                Pattern pattern = Pattern.compile("/watch\\?v=([a-zA-Z0-9_-]{11})");
                Matcher matcher = pattern.matcher(href);

                if (matcher.find()) {
                    String videoId = matcher.group(1);
                    if (!videoIds.contains(videoId)) {
                        videoIds.add(videoId);
                    }
                }
            }

            log.info("Shorts 비디오 ID 추출 완료: {}개", videoIds.size());

        } catch (Exception e) {
            log.error("Shorts 비디오 ID 추출 실패", e);
        }

        return videoIds;
    }

    /**
     * Shorts용 Content 엔티티 생성 (VIDEO_SHORT 타입)
     */
    private Content buildShortsContentEntityInMemory(ContentRawData contentData, Integer platformAccountId,
                                                    String thumbnailUrl, String channelId, Content existingContent) {
        try {
            Content content;
            boolean isUpdate = false;

            if (existingContent != null) {
                // 기존 콘텐츠 업데이트
                content = existingContent;
                isUpdate = true;
                log.debug("기존 Shorts 업데이트: {} (ID: {})", contentData.getExternalContentId(), content.getId());
            } else {
                // 새 Shorts 생성
                content = Content.builder()
                    .platformAccountId(platformAccountId)
                    .platformTypeId("YOUTUBE")
                    .contentTypeId("VIDEO_SHORT")  // Shorts는 VIDEO_SHORT 타입
                    .externalContentId(contentData.getExternalContentId())
                    .contentUrl("https://www.youtube.com/watch?v=" + contentData.getExternalContentId())
                    .snapshotDate(LocalDate.now())
                    .createdAt(LocalDateTime.now())
                    .build();
                log.debug("새 Shorts 생성: {}", contentData.getExternalContentId());
            }

            // 공통 업데이트 필드 (최신 데이터로 갱신)
            content.setTitle(contentData.getTitle());
            content.setDescription(contentData.getDescription());
            content.setDurationSeconds(contentData.getDurationSeconds());
            content.setTotalViews(contentData.getViewsCount());
            content.setTotalLikes(contentData.getLikesCount());
            content.setTotalComments(contentData.getCommentsCount());
            content.setUpdatedAt(LocalDateTime.now());

            // 게시일 파싱
            if (contentData.getPublishedAt() != null) {
                try {
                    OffsetDateTime odt = OffsetDateTime.parse(
                            contentData.getPublishedAt(),
                            DateTimeFormatter.ISO_OFFSET_DATE_TIME
                    );
                    content.setPublishedAt(odt.toLocalDateTime());
                } catch (Exception e) {
                    log.warn("Shorts 게시일 파싱 실패: {} - {}", contentData.getExternalContentId(), contentData.getPublishedAt());
                }
            }

            log.debug("Shorts Content 엔티티 메모리 {}완료: {} - 조회수: {}, 좋아요: {}",
                isUpdate ? "업데이트 " : "생성 ",
                contentData.getExternalContentId(),
                contentData.getViewsCount(),
                contentData.getLikesCount());

            return content;

        } catch (Exception e) {
            log.error("Shorts Content 엔티티 메모리 처리 실패: {}", contentData.getExternalContentId(), e);
            return null;
        }
    }

    /**
     * 채널 홈페이지에서 Shorts 탭이 존재하는지 확인
     */
    private boolean checkShortsTabExists(Document homeDoc) {
        try {
            // YouTube 채널의 Shorts 탭 확인
            // 다양한 패턴으로 Shorts 탭 찾기
            Elements shortsLinks = homeDoc.select("a[href*='/shorts']");
            if (!shortsLinks.isEmpty()) {
                log.info("Shorts 링크 발견: {}개", shortsLinks.size());
                return true;
            }

            // 탭 메뉴에서 "Shorts" 텍스트 찾기
            Elements tabElements = homeDoc.select("yt-tab-shape, paper-tab");
            for (Element tab : tabElements) {
                String tabText = tab.text().toLowerCase();
                if (tabText.contains("shorts") || tabText.contains("short")) {
                    log.info("Shorts 탭 텍스트 발견: {}", tab.text());
                    return true;
                }
            }

            // 스크립트 내에서 Shorts 관련 데이터 찾기
            Elements scripts = homeDoc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("\"text\":\"Shorts\"") ||
                    scriptContent.contains("/shorts") ||
                    scriptContent.contains("\"tabRenderer\"") && scriptContent.contains("shorts")) {
                    log.info("스크립트에서 Shorts 탭 발견");
                    return true;
                }
            }

            log.info("Shorts 탭을 찾을 수 없습니다.");
            return false;

        } catch (Exception e) {
            log.error("Shorts 탭 확인 중 오류 발생", e);
            return false;
        }
    }
}