package com.ssafy.spark.domain.crawling.youtube2.repository;

import com.ssafy.spark.domain.crawling.instagram.entity.Content;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface YoutubeContentRepository extends JpaRepository<Content, Integer> {

    Optional<Content> findByExternalContentId(String externalContentId);

    List<Content> findByPlatformAccountId(Integer platformAccountId);

    List<Content> findByPlatformTypeIdAndExternalContentId(String platformTypeId, String externalContentId);

    List<Content> findByPlatformTypeIdAndExternalContentIdIn(String platformTypeId, List<String> externalContentIds);

    @Query("SELECT c FROM Content c WHERE c.platformAccountId = :platformAccountId AND c.snapshotDate = :snapshotDate")
    List<Content> findByPlatformAccountIdAndSnapshotDate(@Param("platformAccountId") Integer platformAccountId,
                                                        @Param("snapshotDate") LocalDate snapshotDate);

    @Query("SELECT c FROM Content c WHERE c.platformTypeId = 'YOUTUBE' AND c.publishedAt >= :startDate AND c.publishedAt <= :endDate")
    List<Content> findYoutubeContentByDateRange(@Param("startDate") LocalDateTime startDate,
                                              @Param("endDate") LocalDateTime endDate);

    @Query("SELECT COUNT(c) FROM Content c WHERE c.platformTypeId = 'YOUTUBE' AND c.snapshotDate = :date")
    Long countYoutubeContentBySnapshotDate(@Param("date") LocalDate date);

    boolean existsByPlatformTypeIdAndExternalContentId(String platformTypeId, String externalContentId);

    @Query("SELECT DISTINCT c.platformAccountId FROM Content c WHERE c.platformTypeId = 'YOUTUBE'")
    List<Integer> findDistinctYoutubePlatformAccountIds();

    @Query("SELECT c FROM Content c WHERE c.platformTypeId = 'YOUTUBE' ORDER BY c.createdAt DESC")
    List<Content> findAllYoutubeContent();
}