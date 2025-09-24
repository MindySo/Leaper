package com.ssafy.spark.domain.crawling.youtube2.entity;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.EntityListeners;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

@Entity
@Table(name = "youtube_comment")
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@EntityListeners(AuditingEntityListener.class)
public class YoutubeComment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "comment_id")
    private Integer id;

    @Column(name = "external_comment_id", nullable = false, length = 100)
    private String externalCommentId;

    @Column(name = "external_video_id", nullable = false, length = 100)
    private String externalVideoId;

    @Column(name = "external_channel_id", nullable = false, length = 100)
    private String externalChannelId;

    @Column(name = "author_display_name", nullable = false, length = 255)
    private String authorDisplayName;

    @Column(name = "author_profile_image_url", length = 500)
    private String authorProfileImageUrl;

    @Column(name = "author_channel_url", length = 500)
    private String authorChannelUrl;

    @Column(name = "author_channel_id", length = 100)
    private String authorChannelId;

    @Column(name = "text_display", nullable = false, columnDefinition = "TEXT")
    private String textDisplay;

    @Column(name = "text_original", nullable = false, columnDefinition = "TEXT")
    private String textOriginal;

    @Column(name = "parent_id", length = 100)
    private String parentId;

    @Column(name = "like_count", nullable = false)
    private Long likeCount;

    @Column(name = "total_reply_count")
    private Integer totalReplyCount;

    @Column(name = "is_reply", nullable = false)
    private Boolean isReply;

    @Column(name = "can_rate", nullable = false)
    private Boolean canRate;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @Column(name = "updated_at_source")
    private LocalDateTime updatedAtSource;

    @CreatedDate
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}