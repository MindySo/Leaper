package com.ssafy.spark.domain.crawling.youtube2.repository;

import com.ssafy.spark.domain.crawling.youtube2.entity.YoutubeVideo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface YoutubeVideoRepository extends JpaRepository<YoutubeVideo, Integer> {

    Optional<YoutubeVideo> findByExternalVideoId(String externalVideoId);

    List<YoutubeVideo> findByExternalChannelId(String externalChannelId);

    List<YoutubeVideo> findByPlatformAccountId(Integer platformAccountId);

    @Query("SELECT yv FROM YoutubeVideo yv WHERE yv.externalChannelId = :channelId ORDER BY yv.publishedAt DESC")
    List<YoutubeVideo> findByChannelIdOrderByPublishedAtDesc(@Param("channelId") String channelId);

    @Query("SELECT yv FROM YoutubeVideo yv WHERE yv.viewCount >= :minViews")
    List<YoutubeVideo> findVideosWithMinViews(@Param("minViews") Long minViews);

    @Query("SELECT yv FROM YoutubeVideo yv WHERE yv.publishedAt >= :startDate AND yv.publishedAt <= :endDate")
    List<YoutubeVideo> findVideosByDateRange(@Param("startDate") LocalDateTime startDate,
                                           @Param("endDate") LocalDateTime endDate);

    @Query("SELECT yv.externalVideoId FROM YoutubeVideo yv WHERE yv.externalChannelId = :channelId")
    List<String> findVideoIdsByChannelId(@Param("channelId") String channelId);

    @Query("SELECT COUNT(yv) FROM YoutubeVideo yv WHERE yv.snapshotDate = :date")
    Long countBySnapshotDate(@Param("date") LocalDate date);

    boolean existsByExternalVideoId(String externalVideoId);

    List<YoutubeVideo> findByExternalVideoIdAndSnapshotDate(String externalVideoId, LocalDate snapshotDate);

    @Query("SELECT DISTINCT yv.externalChannelId FROM YoutubeVideo yv")
    List<String> findDistinctChannelIds();
}