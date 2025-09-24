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
@Table(name = "youtube_channel")
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@EntityListeners(AuditingEntityListener.class)
public class YoutubeChannel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "channel_id")
    private Integer id;

    @Column(name = "platform_account_id", nullable = false)
    private Integer platformAccountId;

    @Column(name = "external_channel_id", nullable = false, length = 100)
    private String externalChannelId;

    @Column(name = "channel_name", nullable = false, length = 255)
    private String channelName;

    @Column(name = "channel_handle", length = 100)
    private String channelHandle;

    @Column(name = "channel_url", nullable = false, length = 500)
    private String channelUrl;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "profile_image_url", length = 500)
    private String profileImageUrl;

    @Column(name = "banner_image_url", length = 500)
    private String bannerImageUrl;

    @Column(name = "subscriber_count", nullable = false)
    private Long subscriberCount;

    @Column(name = "video_count", nullable = false)
    private Long videoCount;

    @Column(name = "view_count", nullable = false)
    private Long viewCount;

    @Column(length = 10)
    private String country;

    @Column(name = "custom_url", length = 100)
    private String customUrl;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @Column(name = "hidden_subscriber_count", nullable = false)
    private Boolean hiddenSubscriberCount;

    @Column(columnDefinition = "TEXT")
    private String keywords;

    @CreatedDate
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}