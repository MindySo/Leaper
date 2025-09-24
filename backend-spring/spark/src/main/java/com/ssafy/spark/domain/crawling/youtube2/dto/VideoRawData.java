package com.ssafy.spark.domain.crawling.youtube2.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoRawData {
    private String videoId;
    private String channelId;
    private String title;
    private String description;
    private String thumbnailUrl;
    private String publishedAt;
    private String duration;
    private Long viewCount;
    private Long likeCount;
    private Long commentCount;
    private String categoryId;
    private String[] tags;
    private String defaultLanguage;
    private String defaultAudioLanguage;
    private Boolean madeForKids;
    private String videoUrl;
}