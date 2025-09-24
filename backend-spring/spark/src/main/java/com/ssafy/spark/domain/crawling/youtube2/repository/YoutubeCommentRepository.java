package com.ssafy.spark.domain.crawling.youtube2.repository;

import com.ssafy.spark.domain.crawling.youtube2.entity.YoutubeComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface YoutubeCommentRepository extends JpaRepository<YoutubeComment, Integer> {

    Optional<YoutubeComment> findByExternalCommentId(String externalCommentId);

    List<YoutubeComment> findByExternalVideoId(String externalVideoId);

    List<YoutubeComment> findByExternalChannelId(String externalChannelId);

    @Query("SELECT yc FROM YoutubeComment yc WHERE yc.externalVideoId = :videoId AND yc.isReply = false ORDER BY yc.likeCount DESC")
    List<YoutubeComment> findTopLevelCommentsByVideoIdOrderByLikes(@Param("videoId") String videoId);

    @Query("SELECT yc FROM YoutubeComment yc WHERE yc.parentId = :parentId ORDER BY yc.publishedAt ASC")
    List<YoutubeComment> findRepliesByParentId(@Param("parentId") String parentId);

    @Query("SELECT yc FROM YoutubeComment yc WHERE yc.externalVideoId = :videoId AND yc.likeCount >= :minLikes")
    List<YoutubeComment> findCommentsByVideoIdWithMinLikes(@Param("videoId") String videoId,
                                                          @Param("minLikes") Long minLikes);

    @Query("SELECT yc FROM YoutubeComment yc WHERE yc.publishedAt >= :startDate AND yc.publishedAt <= :endDate")
    List<YoutubeComment> findCommentsByDateRange(@Param("startDate") LocalDateTime startDate,
                                               @Param("endDate") LocalDateTime endDate);

    @Query("SELECT COUNT(yc) FROM YoutubeComment yc WHERE yc.externalVideoId = :videoId AND yc.isReply = false")
    Long countTopLevelCommentsByVideoId(@Param("videoId") String videoId);

    @Query("SELECT COUNT(yc) FROM YoutubeComment yc WHERE yc.parentId = :parentId")
    Long countRepliesByParentId(@Param("parentId") String parentId);

    boolean existsByExternalCommentId(String externalCommentId);

    @Query("SELECT DISTINCT yc.externalVideoId FROM YoutubeComment yc")
    List<String> findDistinctVideoIds();
}