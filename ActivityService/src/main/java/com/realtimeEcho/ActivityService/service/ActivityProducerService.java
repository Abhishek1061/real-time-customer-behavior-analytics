package com.realtimeEcho.ActivityService.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.realtimeEcho.ActivityService.dto.ActivityEvent;
import com.realtimeEcho.ActivityService.dto.ActivityRequest;
import java.time.Instant;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ActivityProducerService {

    @Value("${app.kafka.topic.customer-activity}")
    private String topic;

    private final KafkaTemplate<String, ActivityEvent> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public ActivityEvent publish(ActivityRequest request) {
        String identity = hasText(request.getUsername())
                ? request.getUsername()
                : hasText(request.getAnonymousVisitorId())
                        ? request.getAnonymousVisitorId()
                        : "anonymous-" + (hasText(request.getSessionId()) ? request.getSessionId() : UUID.randomUUID());

        ActivityEvent event = ActivityEvent.builder()
                .eventId(UUID.randomUUID().toString())
                .userId(request.getUserId())
                .username(identity)
                .action(request.getAction())
                .page(hasText(request.getPage()) ? request.getPage() : request.getPageUrl())
                .metadataJson(toJson(request))
                .eventTime(request.getTimestamp() == null ? Instant.now() : request.getTimestamp())
                .build();

        String key = identity;
        kafkaTemplate.send(topic, key, event);
        return event;
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String toJson(ActivityRequest request) {
        if (request.getMetadata() == null) {
            return "{}";
        }
        try {
            return objectMapper.writeValueAsString(request.getMetadata());
        } catch (JsonProcessingException ex) {
            return "{\"error\":\"metadata serialization failed\"}";
        }
    }
}
