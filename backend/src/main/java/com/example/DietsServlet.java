package com.example;

import tinderBack.DietInfo;
import tinderBack.FTException;
import tinderBack.TokenAccessException;

import java.util.stream.Collectors;

import org.apache.commons.lang3.StringUtils;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.DietOperation;

import java.util.List;

import java.io.IOException;
import java.io.PrintWriter;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tomcatIntegration.*;

public class DietsServlet extends FTServlet{

    private final ObjectMapper objectMapper = new ObjectMapper();
    
    @Override 
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {

        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        //Отправляем запрос к БД и парсим ответ, затем отправляем на React

        PrintWriter out = resp.getWriter();

        try {
            String token = ServletUtils.getToken(req);
            if (token.equals(null)) {
                token = ServletUtils.freeTokenForEveryone();
                Cookie tokenCookie = new Cookie("token", token);
                tokenCookie.setMaxAge(foodTinder.getTokenLifeTime());
                tokenCookie.setPath("/");
                resp.addCookie(tokenCookie);
            }
        	List<DietInfo> dietsInfo = foodTinder.getDietsInfo(token);
        	out.print("{\"state_flag\": 1, \"access_flag\": 1, \"dietsInfo\": %s}".formatted(
        			StringUtils.join(
	        			'[', 
	            		dietsInfo.stream().map(dietInfo -> 
	            			ServletUtils.convertDietInfoToJSON(dietInfo))
	            		.collect(Collectors.joining(", ")), 
	            		']')));
            /*
             * Преобразование рационов в массив объектов JSON
             * Реализуется как StringUtils.join('[', str, ']'), где
             * str формируется из recipes с помощью Stream API с разделителями ", "
             */
            
            out.flush();
        } catch (FTException e) {
            System.out.println("\nDietsServlet: Error while accessing to FoodTinder:\n" + e.getMessage());
	        out.print("{\"state_flag\": 0}");
	        out.flush();
        } catch (NumberFormatException nfe) {
            System.out.println("\nDietsServlet: Unable to determine ID:\n" + nfe.getMessage());
        } catch (TokenAccessException tae) {
	        out.print("{\"state_flag\": 1, \"access_flag\": 0}");
	    } finally {
	        out.close();
	    }
    }
    
    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
    	req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();

        DietOperation dietsUpdate = objectMapper.readValue(
        		req.getInputStream(), DietOperation.class);
        try {
        	String token = ServletUtils.getToken(req);
        	boolean status;
        	int newId = 0;
        	if (dietsUpdate.isDelete()) {
        		status = foodTinder.deleteDiet(token, dietsUpdate.dietId());
        	} else {
        		newId = foodTinder.createDiet(token, 
        				dietsUpdate.dietId(), dietsUpdate.dietName(), 
        				dietsUpdate.daysCount(), dietsUpdate.mealsNames());
        		status = newId != 0;
        	}
            if (status) {
                out.print("{\"state_flag\": 1, \"update_flag\": 1, \"newId\": %d}".formatted(newId));
            } else {
                out.print("{\"state_flag\": 1, \"update_flag\": 0}");
            }
        } catch (IllegalArgumentException iae) {
            System.out.println("\nLikeServlet: Incorrect period info or operation:\n" 
                + iae.getMessage());
            out.print("{\"state_flag\": 0}");
            out.flush();
        } catch (TokenAccessException tae) {
            out.print("{\"state_flag\": 1, \"access_flag\": 0}");
        } catch (FTException e) {
            System.out.println("\nLikeServlet: Incorrect period info or operation:\n" 
                    + e.getMessage());
                out.print("{\"state_flag\": 0}");
		} finally {
            out.close();
        }
    }
}

