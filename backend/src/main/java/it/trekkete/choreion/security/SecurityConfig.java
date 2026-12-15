package it.trekkete.choreion.security;

import java.util.List;
import java.util.UUID;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.SecurityFilterChain;

import it.trekkete.choreion.user.User;
import it.trekkete.choreion.user.UserRepository;

@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService,
            UserRepository users) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                        .requestMatchers("/api/auth/password-reset/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/verify-email",
                                "/api/auth/verify-email/resend").permitAll()
                        .requestMatchers("/api/system/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/invitations/*").permitAll()
                        .requestMatchers("/actuator/health/**", "/actuator/info").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().denyAll())
                .oauth2ResourceServer(oauth -> oauth.jwt(jwt -> jwt
                        .decoder(jwtService.decoder())
                        .jwtAuthenticationConverter(new DatabaseUserConverter(users))));
        return http.build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    /** Resolves the JWT subject to a live, enabled user. */
    static final class DatabaseUserConverter implements Converter<Jwt, AbstractAuthenticationToken> {

        private final UserRepository users;

        DatabaseUserConverter(UserRepository users) {
            this.users = users;
        }

        @Override
        public AbstractAuthenticationToken convert(Jwt jwt) {
            UUID id;
            try {
                id = UUID.fromString(jwt.getSubject());
            } catch (IllegalArgumentException e) {
                throw new BadCredentialsException("Invalid token subject");
            }
            User user = users.findById(id)
                    .filter(User::isEnabled)
                    .orElseThrow(() -> new BadCredentialsException("User not found or disabled"));
            return new UsernamePasswordAuthenticationToken(AuthUser.of(user), jwt,
                    List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
        }
    }
}
