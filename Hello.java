import java.util.List;

public class Hello {
    public static void main(String[] args) {
        var languages = List.of("Java", "Python", "JavaScript");
        for (String language : languages) {
            greet(language);
        }
    }

    // Try Ctrl+Shift+M to jump between methods.
    private static void greet(String language) {
        System.out.println("Hello, " + language + "!");
    }
}

