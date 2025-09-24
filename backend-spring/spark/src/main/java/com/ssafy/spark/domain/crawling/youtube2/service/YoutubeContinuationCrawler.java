package com.ssafy.spark.domain.crawling.youtube2.service;

import lombok.extern.slf4j.Slf4j;
import org.jsoup.Connection;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
public class YoutubeContinuationCrawler {

    private static final String USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
    private static final int TIMEOUT = 30000;
    private static final int DELAY_BETWEEN_REQUESTS = 500; // 0.5초 대기

    public List<String> crawlAllVideos(String channelUrl, int maxVideos) {
        List<String> allVideoIds = new ArrayList<>();

        try {
            log.info("전체 비디오 크롤링 시작 - 채널: {}, 최대: {}개", channelUrl, maxVideos);

            // 1. 첫 번째 페이지 가져오기
            String videosUrl = channelUrl + "/videos";
            Document firstPage = fetchPage(videosUrl);

            // 2. 첫 페이지에서 비디오 ID들 추출
            List<String> firstPageVideos = extractVideoIds(firstPage);
            allVideoIds.addAll(firstPageVideos);
            log.info("첫 페이지 비디오 {}개 추출", firstPageVideos.size());

            // 3. continuation 토큰 추출
            String continuationToken = extractContinuationToken(firstPage);

            if (continuationToken == null) {
                log.info("continuation 토큰을 찾을 수 없습니다. 첫 페이지 결과만 반환합니다.");
                return allVideoIds;
            }

            log.info("첫 번째 continuation 토큰 발견: {}",
                continuationToken.substring(0, Math.min(20, continuationToken.length())) + "...");

            // 4. continuation 토큰으로 추가 페이지들 가져오기
            int pageCount = 1;
            while (continuationToken != null && allVideoIds.size() < maxVideos) {
                try {
                    // 대기 시간
                    log.info("{}초 대기 중...", DELAY_BETWEEN_REQUESTS / 1000);
                    Thread.sleep(DELAY_BETWEEN_REQUESTS);

                    // 다음 페이지 요청 및 새로운 continuation 토큰 추출
                    ContinuationResult result = fetchMoreVideosWithToken(continuationToken);

                    if (result.videoIds.isEmpty()) {
                        log.info("더 이상 비디오가 없습니다.");
                        break;
                    }

                    allVideoIds.addAll(result.videoIds);
                    pageCount++;

                    log.info("페이지 {} 완료: {}개 비디오 추가 (총 {}개)",
                        pageCount, result.videoIds.size(), allVideoIds.size());

                    // 다음 continuation 토큰 설정
                    continuationToken = result.nextContinuationToken;
                    if (continuationToken != null) {
                        log.info("다음 continuation 토큰 발견: {}",
                            continuationToken.substring(0, Math.min(20, continuationToken.length())) + "...");
                    } else {
                        log.info("더 이상 continuation 토큰이 없습니다.");
                        break;
                    }

                } catch (Exception e) {
                    log.error("페이지 {} 크롤링 실패: {}", pageCount + 1, e.getMessage());
                    break;
                }
            }

            log.info("전체 비디오 크롤링 완료: {}개 비디오, {}개 페이지", allVideoIds.size(), pageCount);
            return allVideoIds;

        } catch (Exception e) {
            log.error("전체 비디오 크롤링 실패", e);
            return allVideoIds;
        }
    }

    private Document fetchPage(String url) throws Exception {
        log.info("페이지 요청: {}", url);

        Document doc = Jsoup.connect(url)
            .userAgent(USER_AGENT)
            .timeout(TIMEOUT)
            .followRedirects(true)
            .get();

        log.info("페이지 응답 성공: {} bytes", doc.toString().length());
        return doc;
    }

    private List<String> extractVideoIds(Document doc) {
        List<String> videoIds = new ArrayList<>();

        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                Pattern[] patterns = {
                    Pattern.compile("\"videoId\":\"([a-zA-Z0-9_-]{11})\""),
                    Pattern.compile("\"watchEndpoint\":\\{\"videoId\":\"([a-zA-Z0-9_-]{11})\""),
                    Pattern.compile("\"/watch\\?v=([a-zA-Z0-9_-]{11})\"")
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
            }

        } catch (Exception e) {
            log.warn("비디오 ID 추출 실패", e);
        }

        return videoIds;
    }

    private String extractContinuationToken(Document doc) {
        try {
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                // continuation 토큰 패턴들
                Pattern[] patterns = {
                    Pattern.compile("\"continuation\":\"([^\"]+)\""),
                    Pattern.compile("\"token\":\"([^\"]+)\""),
                    Pattern.compile("\"continuationCommand\"[^}]*\"token\":\"([^\"]+)\""),
                    Pattern.compile("\"continuationEndpoint\"[^}]*\"continuationCommand\"[^}]*\"token\":\"([^\"]+)\"")
                };

                for (Pattern pattern : patterns) {
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        String token = matcher.group(1);
                        if (token.length() > 20) { // continuation 토큰은 보통 길다
                            return token;
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.warn("continuation 토큰 추출 실패", e);
        }

        return null;
    }

    private List<String> fetchMoreVideos(String continuationToken) {
        List<String> videoIds = new ArrayList<>();

        try {
            // YouTube의 내부 API 엔드포인트 사용
            String apiUrl = "https://www.youtube.com/youtubei/v1/browse?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";

            // POST 요청 본문 구성
            String requestBody = String.format("{\n" +
                "    \"context\": {\n" +
                "        \"client\": {\n" +
                "            \"clientName\": \"WEB\",\n" +
                "            \"clientVersion\": \"2.20231201.01.00\"\n" +
                "        }\n" +
                "    },\n" +
                "    \"continuation\": \"%s\"\n" +
                "}", continuationToken);

            log.info("continuation API 요청: {}", apiUrl);
            log.debug("요청 본문: {}", requestBody);

            // JSoup으로 POST 요청
            Connection.Response response = Jsoup.connect(apiUrl)
                .userAgent(USER_AGENT)
                .timeout(TIMEOUT)
                .header("Content-Type", "application/json")
                .requestBody(requestBody)
                .method(Connection.Method.POST)
                .ignoreContentType(true)
                .execute();

            String responseBody = response.body();
            log.info("continuation API 응답: {} bytes", responseBody.length());

            // 디버깅: 응답의 일부 출력
            if (responseBody.length() > 500) {
                log.info("응답 내용 (처음 500자): {}", responseBody.substring(0, 500));
            } else {
                log.info("전체 응답 내용: {}", responseBody);
            }

            // 응답에서 비디오 ID 추출
            List<String> extractedIds = extractVideoIdsFromJson(responseBody);
            log.info("JSON에서 추출된 비디오 ID 수: {}", extractedIds.size());

            if (extractedIds.isEmpty() && responseBody.contains("videoId")) {
                log.warn("videoId가 응답에 있지만 추출되지 않았습니다. 패턴을 확인해보세요.");
            }

            videoIds.addAll(extractedIds);

        } catch (Exception e) {
            log.error("continuation 요청 실패", e);
        }

        return videoIds;
    }

    private List<String> extractVideoIdsFromJson(String jsonResponse) {
        List<String> videoIds = new ArrayList<>();

        try {
            // YouTube continuation API의 실제 응답 구조에 맞는 정확한 패턴들
            Pattern[] patterns = {
                // 가장 단순하고 확실한 패턴 - 모든 videoId를 찾음
                Pattern.compile("\"videoId\":\\s*\"([a-zA-Z0-9_-]{11})\""),

                // richItemRenderer > content > videoRenderer > videoId 구조
                Pattern.compile("\"richItemRenderer\"[\\s\\S]{1,5000}\"content\"[\\s\\S]{1,1000}\"videoRenderer\"[\\s\\S]{1,500}\"videoId\":\\s*\"([a-zA-Z0-9_-]{11})\""),

                // videoRenderer 직접 매칭
                Pattern.compile("\"videoRenderer\"[\\s\\S]{1,500}\"videoId\":\\s*\"([a-zA-Z0-9_-]{11})\""),

                // watchEndpoint 내의 videoId
                Pattern.compile("\"watchEndpoint\"[\\s\\S]{1,500}\"videoId\":\\s*\"([a-zA-Z0-9_-]{11})\""),

                // navigationEndpoint 내의 watchEndpoint
                Pattern.compile("\"navigationEndpoint\"[\\s\\S]{1,1000}\"watchEndpoint\"[\\s\\S]{1,200}\"videoId\":\\s*\"([a-zA-Z0-9_-]{11})\""),

                // 백업 패턴들
                Pattern.compile("\"gridVideoRenderer\"[\\s\\S]{1,500}\"videoId\":\\s*\"([a-zA-Z0-9_-]{11})\""),
                Pattern.compile("\"compactVideoRenderer\"[\\s\\S]{1,500}\"videoId\":\\s*\"([a-zA-Z0-9_-]{11})\"")
            };

            for (Pattern pattern : patterns) {
                Matcher matcher = pattern.matcher(jsonResponse);
                while (matcher.find()) {
                    String videoId = matcher.group(1);
                    if (isValidVideoId(videoId) && !videoIds.contains(videoId)) {
                        videoIds.add(videoId);
                        log.debug("비디오 ID 발견: {} (패턴: {})", videoId, pattern.pattern());
                    }
                }
            }

            // 추가 디버깅: 응답 구조 분석
            int videoIdCount = (jsonResponse.split("\"videoId\"").length - 1);
            int richItemCount = (jsonResponse.split("\"richItemRenderer\"").length - 1);
            int videoRendererCount = (jsonResponse.split("\"videoRenderer\"").length - 1);
            int contentsCount = (jsonResponse.split("\"contents\"").length - 1);

            log.info("JSON 응답 분석 - videoId: {}개, richItemRenderer: {}개, videoRenderer: {}개, contents: {}개",
                videoIdCount, richItemCount, videoRendererCount, contentsCount);

            if (videoIdCount > 0 && videoIds.isEmpty()) {
                log.warn("videoId는 있지만 패턴에 매치되지 않았습니다. 응답 구조를 상세 분석합니다.");

                // 단순하게 처음 몇 개 videoId만 직접 추출해보기
                Pattern simpleVideoIdPattern = Pattern.compile("\"videoId\":\"([a-zA-Z0-9_-]+)\"");
                Matcher simpleMatch = simpleVideoIdPattern.matcher(jsonResponse);
                int simpleCount = 0;
                log.info("=== 단순 패턴으로 발견된 모든 videoId들 ===");
                while (simpleMatch.find() && simpleCount < 10) {
                    String foundVideoId = simpleMatch.group(1);
                    log.info("발견된 videoId {}: {} (길이: {})", simpleCount + 1, foundVideoId, foundVideoId.length());

                    // 11자리 정확한 것만 골라내기
                    if (isValidVideoId(foundVideoId)) {
                        log.info(">>> 유효한 비디오 ID: {}", foundVideoId);
                        if (!videoIds.contains(foundVideoId)) {
                            videoIds.add(foundVideoId);
                        }
                    }
                    simpleCount++;
                }

                // 첫 번째 videoId 주변 텍스트를 더 많이 출력
                Pattern debugPattern = Pattern.compile("(.{0,100}\"videoId\":\"([^\"]+)\".{0,100})");
                Matcher debugMatcher = debugPattern.matcher(jsonResponse);
                int count = 0;
                log.info("=== videoId 주변 컨텍스트 분석 ===");
                while (debugMatcher.find() && count < 3) {
                    String videoId = debugMatcher.group(2);
                    String context = debugMatcher.group(1).replace("\n", "\\n").replace("\t", "\\t");
                    log.info("컨텍스트 {} (videoId: {}): {}", count + 1, videoId, context);
                    count++;
                }

                // richItemRenderer가 있는지 확인
                if (richItemCount > 0) {
                    Pattern richItemPattern = Pattern.compile("\"richItemRenderer\"[:\\s]*\\{(.{0,200})");
                    Matcher richItemMatcher = richItemPattern.matcher(jsonResponse);
                    if (richItemMatcher.find()) {
                        String richContent = richItemMatcher.group(1).replace("\n", "\\n").replace("\t", "\\t");
                        log.info("richItemRenderer 시작 부분: {}", richContent);
                    }
                }

                // videoRenderer 구조도 확인
                if (videoRendererCount > 0) {
                    Pattern videoRendererPattern = Pattern.compile("\"videoRenderer\"[:\\s]*\\{(.{0,200})");
                    Matcher videoRendererMatcher = videoRendererPattern.matcher(jsonResponse);
                    if (videoRendererMatcher.find()) {
                        String videoContent = videoRendererMatcher.group(1).replace("\n", "\\n").replace("\t", "\\t");
                        log.info("videoRenderer 시작 부분: {}", videoContent);
                    }
                }

                log.info("직접 추출로 찾은 비디오 ID 개수: {}", videoIds.size());
            }

        } catch (Exception e) {
            log.warn("JSON 응답에서 비디오 ID 추출 실패", e);
        }

        return videoIds;
    }

    private ContinuationResult fetchMoreVideosWithToken(String continuationToken) {
        try {
            // YouTube의 내부 API 엔드포인트 사용
            String apiUrl = "https://www.youtube.com/youtubei/v1/browse?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";

            // POST 요청 본문 구성
            String requestBody = String.format("{\n" +
                "    \"context\": {\n" +
                "        \"client\": {\n" +
                "            \"clientName\": \"WEB\",\n" +
                "            \"clientVersion\": \"2.20231201.01.00\"\n" +
                "        }\n" +
                "    },\n" +
                "    \"continuation\": \"%s\"\n" +
                "}", continuationToken);

            log.info("continuation API 요청: {}", apiUrl);
            log.debug("요청 본문: {}", requestBody);

            // JSoup으로 POST 요청
            Connection.Response response = Jsoup.connect(apiUrl)
                .userAgent(USER_AGENT)
                .timeout(TIMEOUT)
                .header("Content-Type", "application/json")
                .requestBody(requestBody)
                .method(Connection.Method.POST)
                .ignoreContentType(true)
                .execute();

            String responseBody = response.body();
            log.info("continuation API 응답: {} bytes", responseBody.length());

            // 응답에서 비디오 ID 추출
            List<String> extractedIds = extractVideoIdsFromJson(responseBody);
            log.info("JSON에서 추출된 비디오 ID 수: {}", extractedIds.size());

            // 다음 continuation 토큰 추출
            String nextToken = extractContinuationTokenFromJson(responseBody);
            if (nextToken != null) {
                log.info("다음 continuation 토큰 추출 성공");
            }

            return new ContinuationResult(extractedIds, nextToken);

        } catch (Exception e) {
            log.error("continuation 요청 실패", e);
            return new ContinuationResult(new ArrayList<>(), null);
        }
    }

    private String extractContinuationTokenFromJson(String jsonResponse) {
        try {
            log.info("continuation 토큰 추출 시작");

            // YouTube API 응답에서 continuation 토큰 패턴들 (더 다양하게)
            Pattern[] patterns = {
                // 가장 일반적인 continuation 패턴들
                Pattern.compile("\"continuation\":\\s*\"([^\"]{50,})\""),
                Pattern.compile("\"token\":\\s*\"([^\"]{50,})\""),

                // continuationCommand 내의 token
                Pattern.compile("\"continuationCommand\"[\\s\\S]{1,500}\"token\":\\s*\"([^\"]{50,})\""),
                Pattern.compile("\"continuationEndpoint\"[\\s\\S]{1,1000}\"continuationCommand\"[\\s\\S]{1,500}\"token\":\\s*\"([^\"]{50,})\""),

                // gridContinuation, sectionListContinuation 등
                Pattern.compile("\"gridContinuation\"[\\s\\S]{1,500}\"token\":\\s*\"([^\"]{50,})\""),
                Pattern.compile("\"sectionListContinuation\"[\\s\\S]{1,500}\"token\":\\s*\"([^\"]{50,})\""),

                // appendContinuationItemsAction 다음에 오는 continuation
                Pattern.compile("\"appendContinuationItemsAction\"[\\s\\S]{1,10000}\"continuationItems\"[\\s\\S]{1,50000}\"continuationItemRenderer\"[\\s\\S]{1,1000}\"continuationEndpoint\"[\\s\\S]{1,500}\"continuationCommand\"[\\s\\S]{1,200}\"token\":\\s*\"([^\"]{50,})\""),

                // 짧은 범위로 더 정확하게
                Pattern.compile("\"continuationItemRenderer\"[\\s\\S]{1,1000}\"token\":\\s*\"([^\"]{50,})\""),

                // 백업 패턴들
                Pattern.compile("continuation[^\"]*\"[^\"]*\"([^\"]{50,})\""),
                Pattern.compile("\"clickTrackingParams\"[\\s\\S]{1,200}\"token\":\\s*\"([^\"]{50,})\"")
            };

            for (int i = 0; i < patterns.length; i++) {
                Pattern pattern = patterns[i];
                Matcher matcher = pattern.matcher(jsonResponse);
                if (matcher.find()) {
                    String token = matcher.group(1);
                    if (token.length() > 40) { // continuation 토큰은 보통 매우 길다
                        log.info("continuation 토큰 추출 성공 (패턴 {}): {}...", i + 1, token.substring(0, Math.min(30, token.length())));
                        return token;
                    }
                }
            }

            // 디버깅: continuation 관련 키워드들이 있는지 확인
            int continuationCount = (jsonResponse.split("continuation").length - 1);
            int tokenCount = (jsonResponse.split("\"token\"").length - 1);
            int continuationItemCount = (jsonResponse.split("continuationItemRenderer").length - 1);

            log.warn("continuation 토큰을 찾을 수 없습니다. continuation: {}개, token: {}개, continuationItemRenderer: {}개",
                continuationCount, tokenCount, continuationItemCount);

            // 첫 번째 continuation 관련 텍스트 출력
            if (continuationCount > 0) {
                int continuationIndex = jsonResponse.indexOf("continuation");
                if (continuationIndex != -1) {
                    int start = Math.max(0, continuationIndex - 100);
                    int end = Math.min(jsonResponse.length(), continuationIndex + 300);
                    String context = jsonResponse.substring(start, end);
                    log.info("첫 번째 continuation 주변 텍스트: {}", context);
                }
            }

        } catch (Exception e) {
            log.warn("JSON에서 continuation 토큰 추출 실패", e);
        }

        return null;
    }

    private boolean isValidVideoId(String videoId) {
        return videoId != null &&
               videoId.length() == 11 &&
               videoId.matches("[a-zA-Z0-9_-]{11}");
    }

    private static class ContinuationResult {
        final List<String> videoIds;
        final String nextContinuationToken;

        ContinuationResult(List<String> videoIds, String nextContinuationToken) {
            this.videoIds = videoIds;
            this.nextContinuationToken = nextContinuationToken;
        }
    }
}