package dto;

public record ProfileRequest(String token, int id, String name, String birthday, 
    String gender, double height, double weight, String email) {
    
}
