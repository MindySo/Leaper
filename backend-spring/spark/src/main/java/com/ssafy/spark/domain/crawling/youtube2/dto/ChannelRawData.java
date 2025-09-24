package com.ssafy.spark.domain.crawling.youtube2.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChannelRawData {
    private String channelId;
    private String channelName;
    private String channelHandle;
    private String channelUrl;
    private String description;
    private String profileImageUrl;
    private String bannerImageUrl;
    private Long subscriberCount;
    private Long videoCount;
    private Long viewCount;
    private String country;
    private String customUrl;
    private String publishedAt;
    private Boolean hiddenSubscriberCount;
    private String keywords;
}