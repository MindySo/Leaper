package com.ssafy.spark.domain.crawling.youtube2.repository;

import com.ssafy.spark.domain.crawling.youtube2.entity.YoutubeChannel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface YoutubeChannelRepository extends JpaRepository<YoutubeChannel, Integer> {

    Optional<YoutubeChannel> findByExternalChannelId(String externalChannelId);

    Optional<YoutubeChannel> findByPlatformAccountId(Integer platformAccountId);

    List<YoutubeChannel> findByChannelNameContaining(String channelName);

    @Query("SELECT yc FROM YoutubeChannel yc WHERE yc.subscriberCount >= :minSubscribers")
    List<YoutubeChannel> findChannelsWithMinSubscribers(@Param("minSubscribers") Long minSubscribers);

    @Query("SELECT yc.externalChannelId FROM YoutubeChannel yc")
    List<String> findAllExternalChannelIds();

    boolean existsByExternalChannelId(String externalChannelId);

    boolean existsByPlatformAccountId(Integer platformAccountId);
}