package com.ssafy.spark.domain.crawling.youtube2.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CommentRawData {
    private String commentId;
    private String videoId;
    private String channelId;
    private String authorDisplayName;
    private String authorProfileImageUrl;
    private String authorChannelUrl;
    private String authorChannelId;
    private String textDisplay;
    private String textOriginal;
    private String parentId;
    private Long likeCount;
    private String publishedAt;
    private String updatedAt;
    private Boolean canRate;
    private Integer totalReplyCount;
    private Boolean isReply;
}