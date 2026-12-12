package it.trekkete.choreion.content;

import java.util.List;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Stores the tempo changes of a piece as a JSON array. */
@Converter
public class TempoChangesConverter implements AttributeConverter<List<TempoChange>, String> {

    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final TypeReference<List<TempoChange>> TYPE = new TypeReference<>() {
    };

    @Override
    public String convertToDatabaseColumn(List<TempoChange> changes) {
        return JSON.writeValueAsString(changes == null ? List.of() : changes);
    }

    @Override
    public List<TempoChange> convertToEntityAttribute(String json) {
        return json == null || json.isBlank() ? List.of() : List.copyOf(JSON.readValue(json, TYPE));
    }
}
