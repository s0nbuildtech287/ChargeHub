package com.chargehub.repository;

import com.chargehub.domain.DirectMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DirectMessageRepository extends JpaRepository<DirectMessage, Long> {

    List<DirectMessage> findBySenderIdOrRecipientIdOrderByCreatedAtDesc(Long senderId, Long recipientId);

    @Query("SELECT m FROM DirectMessage m WHERE " +
           "(m.senderId = :a AND m.recipientId = :b) OR (m.senderId = :b AND m.recipientId = :a) " +
           "ORDER BY m.createdAt ASC")
    List<DirectMessage> findConversation(@Param("a") Long userA, @Param("b") Long userB);
}
