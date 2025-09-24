package com.ssafy.spark.domain.crawling.youtube2.service;

import com.ssafy.spark.domain.crawling.youtube2.dto.ChannelRawData;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
public class YoutubeChannelParser {

    public ChannelRawData parseChannelInfo(Document doc, String channelUrl) {
        try {
            log.info("YouTube 채널 정보 파싱 시작");

            ChannelRawData.ChannelRawDataBuilder builder = ChannelRawData.builder();

            // 채널 이름 추출
            String channelName = extractChannelName(doc);
            builder.channelName(channelName);

            // 채널 핸들 추출
            String channelHandle = extractChannelHandle(doc);
            builder.channelHandle(channelHandle);

            // 채널 URL 설정
            builder.channelUrl(channelUrl);

            // 채널 설명 추출
            String description = extractDescription(doc);
            builder.description(description);

            // 프로필 이미지 URL 추출
            String profileImageUrl = extractProfileImageUrl(doc);
            builder.profileImageUrl(profileImageUrl);

            // 구독자 수 추출
            Long subscriberCount = extractSubscriberCount(doc);
            builder.subscriberCount(subscriberCount);

            // 비디오 수 추출
            Long videoCount = extractVideoCount(doc);
            builder.videoCount(videoCount);

            // 조회수 추출
            Long viewCount = extractViewCount(doc);
            builder.viewCount(viewCount);

            // 채널 ID 추출 (HTML 내 데이터에서)
            String channelId = extractChannelId(doc);
            builder.channelId(channelId);

            log.info("채널 정보 파싱 완료: {}", channelName);
            return builder.build();

        } catch (Exception e) {
            log.error("채널 정보 파싱 실패", e);
            throw new RuntimeException("채널 정보 파싱 중 오류 발생", e);
        }
    }

    private String extractChannelName(Document doc) {
        try {
            // 메타태그에서 채널명 추출
            Element titleMeta = doc.selectFirst("meta[property=og:title]");
            if (titleMeta != null) {
                return titleMeta.attr("content");
            }

            // title 태그에서 추출
            Element title = doc.selectFirst("title");
            if (title != null) {
                String titleText = title.text();
                // "채널명 - YouTube" 형태에서 채널명만 추출
                if (titleText.contains(" - YouTube")) {
                    return titleText.replace(" - YouTube", "");
                }
                return titleText;
            }

            return null;
        } catch (Exception e) {
            log.warn("채널 이름 추출 실패", e);
            return null;
        }
    }

    private String extractChannelHandle(Document doc) {
        try {
            // 페이지 내 스크립트에서 채널 핸들 찾기
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();
                if (scriptContent.contains("@")) {
                    Pattern pattern = Pattern.compile("\"@([^\"]+)\"");
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        return "@" + matcher.group(1);
                    }
                }
            }

            return null;
        } catch (Exception e) {
            log.warn("채널 핸들 추출 실패", e);
            return null;
        }
    }

    private String extractDescription(Document doc) {
        try {
            // 메타태그에서 설명 추출
            Element descMeta = doc.selectFirst("meta[name=description]");
            if (descMeta != null) {
                return descMeta.attr("content");
            }

            Element ogDescMeta = doc.selectFirst("meta[property=og:description]");
            if (ogDescMeta != null) {
                return ogDescMeta.attr("content");
            }

            return null;
        } catch (Exception e) {
            log.warn("채널 설명 추출 실패", e);
            return null;
        }
    }

    private String extractProfileImageUrl(Document doc) {
        try {
            // 메타태그에서 이미지 URL 추출
            Element imageMeta = doc.selectFirst("meta[property=og:image]");
            if (imageMeta != null) {
                return imageMeta.attr("content");
            }

            return null;
        } catch (Exception e) {
            log.warn("프로필 이미지 URL 추출 실패", e);
            return null;
        }
    }

    private Long extractSubscriberCount(Document doc) {
        try {
            // 페이지 내 스크립트에서 구독자 수 찾기
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                // 다양한 패턴으로 구독자 수 찾기
                Pattern[] patterns = {
                    Pattern.compile("\"subscriberCountText\"[^}]*\"simpleText\":\"([^\"]+)\""),
                    Pattern.compile("\"subscriberCountText\"[^}]*\"runs\":\\[\\{\"text\":\"([^\"]+)\""),
                    Pattern.compile("\"videoOwnerRenderer\"[^}]*\"subscriberCountText\"[^}]*\"simpleText\":\"([^\"]+)\""),
                    Pattern.compile("subscribers?[\"']?[^0-9]*([0-9.]+[KMB]?)"),
                    Pattern.compile("구독자\\s*([0-9,.]+[만천]?명?)"),
                    Pattern.compile("\"text\":\"([0-9.]+[KMB]?\\s*subscribers?)\""),
                    Pattern.compile("\"simpleText\":\"([0-9.]+[KMB]?명?\\s*구독자)\"")
                };

                for (Pattern pattern : patterns) {
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        String subscriberText = matcher.group(1);
                        Long count = parseSubscriberCount(subscriberText);
                        if (count > 0) {
                            log.info("구독자 수 추출 성공: {} -> {}", subscriberText, count);
                            return count;
                        }
                    }
                }
            }

            return 0L;
        } catch (Exception e) {
            log.warn("구독자 수 추출 실패", e);
            return 0L;
        }
    }

    private Long parseSubscriberCount(String subscriberText) {
        try {
            if (subscriberText == null || subscriberText.isEmpty()) {
                return 0L;
            }

            // 텍스트 정리
            String cleanText = subscriberText.toLowerCase()
                .replaceAll("subscribers?", "")
                .replaceAll("구독자", "")
                .replaceAll("명", "")
                .replaceAll("[,\\s]", "")
                .trim();

            if (cleanText.isEmpty()) {
                return 0L;
            }

            // 한국어 단위 처리
            if (cleanText.contains("만")) {
                String numberPart = cleanText.replace("만", "");
                double value = Double.parseDouble(numberPart);
                return (long) (value * 10_000);
            }

            // 영어 단위 처리
            if (cleanText.contains("m")) {
                String numberPart = cleanText.replace("m", "");
                double value = Double.parseDouble(numberPart);
                return (long) (value * 1_000_000);
            } else if (cleanText.contains("k")) {
                String numberPart = cleanText.replace("k", "");
                double value = Double.parseDouble(numberPart);
                return (long) (value * 1_000);
            } else if (cleanText.contains("b")) {
                String numberPart = cleanText.replace("b", "");
                double value = Double.parseDouble(numberPart);
                return (long) (value * 1_000_000_000);
            } else {
                // 순수 숫자
                return Long.parseLong(cleanText);
            }
        } catch (Exception e) {
            log.warn("구독자 수 파싱 실패: {}", subscriberText, e);
            return 0L;
        }
    }

    private Long extractVideoCount(Document doc) {
        try {
            // 페이지 내 스크립트에서 비디오 수 찾기 (구현 필요)
            // YouTube의 경우 채널 페이지에서 직접적으로 비디오 수를 얻기 어려울 수 있음
            return 0L;
        } catch (Exception e) {
            log.warn("비디오 수 추출 실패", e);
            return 0L;
        }
    }

    private Long extractViewCount(Document doc) {
        try {
            // 페이지 내 스크립트에서 총 조회수 찾기 (구현 필요)
            // YouTube의 경우 채널 페이지에서 직접적으로 총 조회수를 얻기 어려울 수 있음
            return 0L;
        } catch (Exception e) {
            log.warn("조회수 추출 실패", e);
            return 0L;
        }
    }

    private String extractChannelId(Document doc) {
        try {
            // 페이지 내 스크립트에서 채널 ID 찾기
            Elements scripts = doc.select("script");
            for (Element script : scripts) {
                String scriptContent = script.data();

                // 다양한 패턴으로 채널 ID 찾기
                Pattern[] patterns = {
                    Pattern.compile("\"channelId\":\"(UC[^\"]+)\""),
                    Pattern.compile("\"externalChannelId\":\"(UC[^\"]+)\""),
                    Pattern.compile("\"browseEndpoint\":\\{\"browseId\":\"(UC[^\"]+)\""),
                    Pattern.compile("\"webChannelUrl\":\"https://www\\.youtube\\.com/channel/(UC[^\"]+)\""),
                    Pattern.compile("\"canonicalChannelUrl\":\"https://www\\.youtube\\.com/channel/(UC[^\"]+)\"")
                };

                for (Pattern pattern : patterns) {
                    Matcher matcher = pattern.matcher(scriptContent);
                    if (matcher.find()) {
                        String channelId = matcher.group(1);
                        if (channelId.startsWith("UC")) {
                            log.info("채널 ID 추출 성공: {}", channelId);
                            return channelId;
                        }
                    }
                }
            }

            // 메타 태그에서도 시도
            Element linkElement = doc.selectFirst("link[rel=canonical]");
            if (linkElement != null) {
                String href = linkElement.attr("href");
                if (href.contains("/channel/UC")) {
                    String channelId = href.substring(href.lastIndexOf("/channel/") + 9);
                    if (channelId.startsWith("UC")) {
                        log.info("메타 태그에서 채널 ID 추출: {}", channelId);
                        return channelId;
                    }
                }
            }

            return null;
        } catch (Exception e) {
            log.warn("채널 ID 추출 실패", e);
            return null;
        }
    }
}