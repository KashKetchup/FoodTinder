package dto;

public record LoginRequest
(
    String login, 
    String password, 
    String servChallenge, 
    String clientChallenge
) {}
