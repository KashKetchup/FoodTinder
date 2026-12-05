package dto;

public record LikeRequest (String token, int recipeId, int operation) {
    // 0 - like, 1 - dislike
}
