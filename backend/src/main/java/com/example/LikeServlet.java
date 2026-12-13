package com.example;

import java.io.IOException;
import java.io.PrintWriter;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.LikeRequest;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tinderBack.TokenAccessException;
import tomcatIntegration.FTServlet;

public class LikeServlet extends FTServlet {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
    	req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();
        try {

            LikeRequest likeRequest = objectMapper.readValue(
            		req.getInputStream(), LikeRequest.class);

            String token = ServletUtils.getToken(req, resp, foodTinder.getTokenLifeTime());
            
            int recipeId = likeRequest.recipeId();
            int operation = likeRequest.operation();

            if (recipeId >= 0) {
                boolean result = false;
                if (operation == 0) {
                    result = foodTinder.likeRecipe(token, recipeId);
                } else if (operation == 1) {
                    result = foodTinder.unlikeRecipe(token, recipeId);
                } else {
                    throw new IllegalArgumentException("Incorrect operation");
                }
                
                if (result) {
                    out.print("{\"state_flag\": 1, \"access_flag\": 1, \"like_flag\": 1}");
                } else {
                    out.print("{\"state_flag\": 1, \"access_flag\": 1, \"like_flag\": 0}");
                }
                
            } else {
                throw new IllegalArgumentException("Recipe id less than 0");
            }
            
            
        } catch (FTException fte) {
            System.out.println("\nLikeServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
            out.print("{\"state_flag\": 0}");
            out.flush();
        } catch (IllegalArgumentException iae) {
            System.out.println("\nLikeServlet: Incorrect recipe id or operation:\n" 
                + iae.getMessage());
            out.print("{\"state_flag\": 0}");
            out.flush();
        } catch (TokenAccessException tae) {
            out.print("{\"state_flag\": 1, \"access_flag\": 0}");
        } finally {
            out.close();
        }
    }
    
}
