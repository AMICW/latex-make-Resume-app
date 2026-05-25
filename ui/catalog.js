window.ResumeCatalog = {
    "generatedAt":  "2026-05-26T02:22:32",
    "templates":  [
                      {
                          "id":  "classic-blue",
                          "name":  "Classic Blue 中文单页简历",
                          "description":  "蓝色分隔线、紧凑信息密度、适合中文求职和校园经历较多的简历。",
                          "engine":  "xelatex",
                          "entry":  "main.tex",
                          "mode":  "content",
                          "language":  "zh",
                          "preview":  "../templates/classic-blue/preview.svg",
                          "contentSections":  [
                                                  "header",
                                                  "education",
                                                  "campus-experience",
                                                  "awards-skills",
                                                  "self-evaluation"
                                              ]
                      },
                      {
                          "id":  "imported-simple-demo",
                          "name":  "Imported Simple Demo",
                          "description":  "Imported third-party LaTeX resume template.",
                          "engine":  "xelatex",
                          "entry":  "main.tex",
                          "mode":  "standalone",
                          "language":  "unknown",
                          "preview":  "../templates/imported-simple-demo/preview.svg",
                          "contentSections":  [

                                              ]
                      },
                      {
                          "id":  "starter-blue",
                          "name":  "Starter Blue Template",
                          "description":  "Template copied from classic-blue.",
                          "engine":  "xelatex",
                          "entry":  "main.tex",
                          "mode":  "content",
                          "language":  "zh",
                          "preview":  "../templates/starter-blue/preview.svg",
                          "contentSections":  [
                                                  "header",
                                                  "education",
                                                  "campus-experience",
                                                  "awards-skills",
                                                  "self-evaluation"
                                              ]
                      }
                  ],
    "resumes":  [
                    {
                        "id":  "1",
                        "title":  "1",
                        "template":  "classic-blue",
                        "language":  "zh",
                        "contentDir":  "resumes/1/content/zh",
                        "outputName":  "resume-1.pdf"
                    },
                    {
                        "id":  "example-blank",
                        "title":  "示例空白简历",
                        "template":  "classic-blue",
                        "language":  "zh",
                        "contentDir":  "resumes/example-blank/content/zh",
                        "outputName":  "resume-example-blank.pdf"
                    },
                    {
                        "id":  "imported-simple-demo",
                        "title":  "Imported Simple Demo",
                        "template":  "imported-simple-demo",
                        "language":  "zh",
                        "contentDir":  "resumes/imported-simple-demo/content/zh",
                        "outputName":  "resume-imported-simple-demo.pdf"
                    },
                    {
                        "id":  "michengwen-general",
                        "title":  "米承文 - 通用中文简历",
                        "template":  "classic-blue",
                        "language":  "zh",
                        "contentDir":  "resumes/michengwen-general/content/zh",
                        "outputName":  "resume-michengwen-general.pdf"
                    },
                    {
                        "id":  "michengwen-transport",
                        "title":  "米承文 - 交通运输方向",
                        "template":  "classic-blue",
                        "language":  "zh",
                        "contentDir":  "resumes/michengwen-transport/content/zh",
                        "outputName":  "resume-michengwen-transport.pdf"
                    },
                    {
                        "id":  "visual-choice-demo",
                        "title":  "Visual Choice Demo",
                        "template":  "starter-blue",
                        "language":  "zh",
                        "contentDir":  "resumes/visual-choice-demo/content/zh",
                        "outputName":  "resume-visual-choice-demo.pdf"
                    }
                ]
};
