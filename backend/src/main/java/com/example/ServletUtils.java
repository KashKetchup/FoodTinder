package com.example;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import tinderBack.Diet;
import tinderBack.Recipe;

public class ServletUtils {
	public static String convertRecipeToJSON(Recipe recipe) {
		return String.format(
                "{\"id\": %d" + 
                ", \"title\": \"%s\"" + 
                ", \"description\": \"%s\"" + 
                ", \"image_url\": \"%s\"" +
                ", \"cookingTime\": %d" +
                ", \"rate\": %d" +
                ", \"calories\": \"%f\"" +
                ", \"proteins\": \"%f\"" +
                ", \"fats\": \"%f\"" +
                ", \"carbs\": \"%f\"" +
                ", \"difficulty\": %d}",
                recipe.recipeId(), recipe.name(),
                recipe.description(), recipe.imagePath(),
                recipe.cookingTime(), recipe.rate(), 
                recipe.calories(), recipe.proteins(),
                recipe.fats(), recipe.carbs(), recipe.difficulty());
	}
	
    // public static String getCookie(String cookieName, Cookie[] cookies) {
    //     if (cookies != null) {
    //         for (Cookie cookie : cookies) {
    //             if (cookieName.equals(cookie.getName())) {
    //                 return cookie.getValue();
    //             }
    //         }
    //     }
    //     return null;
    // }

    public static String getToken(HttpServletRequest req) {
        Cookie[] cookies = req.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if ("token".equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        return null;
    }
}
